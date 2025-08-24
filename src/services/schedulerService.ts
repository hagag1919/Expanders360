import Bull from 'bull';
import cron from 'node-cron';
import DatabaseService from './databaseService';
import EmailService from './emailService';
import { Project, Vendor, Match } from '@/types/database';

export interface SchedulerConfig {
  redisUrl?: string;
  enableScheduler?: boolean;
  dailyDigestTime?: string; 
  slaCheckInterval?: string; 
  matchRefreshInterval?: string;
}

export interface JobData {
  type: 'refresh_matches' | 'check_sla' | 'send_digest';
  projectId?: number;
  userId?: number;
  [key: string]: unknown;
}

class SchedulerService {
  private queue!: Bull.Queue<JobData>;
  private databaseService: DatabaseService;
  private emailService: EmailService;
  private config: SchedulerConfig;
  private isInitialized = false;

  constructor(config: SchedulerConfig = {}) {
    this.databaseService = new DatabaseService();
    this.emailService = new EmailService();
    this.config = {
      redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
      enableScheduler: process.env.ENABLE_SCHEDULER !== 'false',
      dailyDigestTime: process.env.DAILY_DIGEST_CRON || '0 8 * * *', 
      slaCheckInterval: process.env.SLA_CHECK_CRON || '0 */6 * * *', 
      matchRefreshInterval: process.env.MATCH_REFRESH_CRON || '0 */4 * * *', 
      ...config
    };

    this.initialize();
  }

  private async initialize() {
    try {
      if (this.config.enableScheduler) {
        this.queue = new Bull('expanders360-jobs', this.config.redisUrl!);
        
        this.setupJobProcessors();
        
        this.setupCronJobs();
        
        this.isInitialized = true;
        console.log('✅ Scheduler service initialized');
      } else {
        console.log('⏸️ Scheduler service disabled');
      }
    } catch (error) {
      console.error('❌ Failed to initialize scheduler service:', error);
      this.isInitialized = false;
    }
  }

  private setupJobProcessors() {
    this.queue.process('refresh_matches', 10, async (job) => {
      const { projectId } = job.data;
      
      if (projectId) {
        return this.refreshProjectMatches(projectId);
      } else {
        return this.refreshAllActiveProjectMatches();
      }
    });

    this.queue.process('check_sla', 5, async () => {
      return this.checkSLAViolations();
    });

    this.queue.process('send_digest', 10, async (job) => {
      const { userId } = job.data;
      
      if (userId) {
        return this.sendUserDigest(userId);
      } else {
        return this.sendAllUserDigests();
      }
    });

    console.log('📝 Job processors configured');
  }

  private setupCronJobs() {
    if (!this.config.enableScheduler) return;

    cron.schedule(this.config.dailyDigestTime!, () => {
      this.queue.add('send_digest', { type: 'send_digest' }, {
        removeOnComplete: 10,
        removeOnFail: 5
      });
    });

    cron.schedule(this.config.slaCheckInterval!, () => {
      this.queue.add('check_sla', { type: 'check_sla' }, {
        removeOnComplete: 10,
        removeOnFail: 5
      });
    });

    cron.schedule(this.config.matchRefreshInterval!, () => {
      this.queue.add('refresh_matches', { type: 'refresh_matches' }, {
        removeOnComplete: 10,
        removeOnFail: 5
      });
    });

    console.log('⏰ Cron jobs scheduled');
  }

  async scheduleMatchRefresh(projectId?: number, delay = 0): Promise<void> {
    if (this.isInitialized) {
      await this.queue.add(
        'refresh_matches',
        { type: 'refresh_matches', projectId },
        { delay, removeOnComplete: 10, removeOnFail: 5 }
      );
    } else {
      if (projectId) {
        await this.refreshProjectMatches(projectId);
      } else {
        await this.refreshAllActiveProjectMatches();
      }
    }
  }

  async scheduleSLACheck(delay = 0): Promise<void> {
    if (this.isInitialized) {
      await this.queue.add(
        'check_sla',
        { type: 'check_sla' },
        { delay, removeOnComplete: 10, removeOnFail: 5 }
      );
    } else {
      await this.checkSLAViolations();
    }
  }

  async scheduleDigest(userId?: number, delay = 0): Promise<void> {
    if (this.isInitialized) {
      await this.queue.add(
        'send_digest',
        { type: 'send_digest', userId },
        { delay, removeOnComplete: 10, removeOnFail: 5 }
      );
    } else {
      if (userId) {
        await this.sendUserDigest(userId);
      } else {
        await this.sendAllUserDigests();
      }
    }
  }

  private async refreshProjectMatches(projectId: number): Promise<{ projectId: number; matchCount: number }> {
    try {
      const project = await this.databaseService.getProjectById(projectId);
      if (!project || project.status !== 'active') {
        return { projectId, matchCount: 0 };
      }

      const oldMatches = await this.databaseService.getMatchesByProject(projectId);
      const newMatches = await this.databaseService.rebuildProjectMatches(projectId);
      
      if (newMatches.length > oldMatches.length) {
        await this.notifyNewMatches(project, newMatches);
      }

      console.log(`🔄 Refreshed matches for project ${projectId}: ${newMatches.length} matches`);
      return { projectId, matchCount: newMatches.length };
    } catch (error) {
      console.error(`❌ Failed to refresh matches for project ${projectId}:`, error);
      throw error;
    }
  }

  private async refreshAllActiveProjectMatches(): Promise<{ refreshed: number; errors: number }> {
    try {
      const projects = await this.databaseService.getAllProjects();
      const activeProjects = projects.filter(p => p.status === 'active');
      
      let refreshed = 0;
      let errors = 0;

      for (const project of activeProjects) {
        try {
          await this.refreshProjectMatches(project.id);
          refreshed++;
        } catch (error) {
          console.error(`Failed to refresh project ${project.id}:`, error);
          errors++;
        }
      }

      console.log(`🔄 Batch match refresh completed: ${refreshed} success, ${errors} errors`);
      return { refreshed, errors };
    } catch (error) {
      console.error('❌ Failed to refresh all project matches:', error);
      throw error;
    }
  }

  private async checkSLAViolations(): Promise<{ violations: number; notifications: number }> {
    try {
      const violations = await this.findSLAViolations();
      let notifications = 0;

      if (violations.length > 0) {
        const violationsByUser = new Map<string, typeof violations>();
        
        for (const violation of violations) {
          const project = await this.databaseService.getProjectById(violation.projectId);
          if (project) {
            const client = await this.databaseService.getClientById(project.client_id);
            if (client) {
              const email = client.contact_email;
              if (!violationsByUser.has(email)) {
                violationsByUser.set(email, []);
              }
              violationsByUser.get(email)!.push(violation);
            }
          }
        }

        for (const [email, userViolations] of violationsByUser) {
          try {
            await this.emailService.sendSLAExpiredNotification(email, userViolations);
            notifications++;
          } catch (error) {
            console.error(`Failed to send SLA notification to ${email}:`, error);
          }
        }
      }

      console.log(`⚠️ SLA check completed: ${violations.length} violations, ${notifications} notifications sent`);
      return { violations: violations.length, notifications };
    } catch (error) {
      console.error('❌ Failed to check SLA violations:', error);
      throw error;
    }
  }

  private async findSLAViolations(): Promise<(Vendor & { projectId: number; daysSinceMatch: number })[]> {

    const sql = `
      SELECT 
        v.*,
        m.project_id as projectId,
        DATEDIFF(NOW(), m.created_at) as daysSinceMatch
      FROM vendors v
      JOIN matches m ON v.id = m.vendor_id
      JOIN projects p ON m.project_id = p.id
      WHERE p.status = 'active'
        AND DATEDIFF(NOW(), m.created_at) * 24 > v.response_sla_hours
    `;

    try {
      const result = await this.databaseService['db'].querySelect(sql);
      return result as (Vendor & { projectId: number; daysSinceMatch: number })[];
    } catch (error) {
      console.error('Failed to find SLA violations:', error);
      return [];
    }
  }

  private async sendUserDigest(userId: number): Promise<boolean> {
    try {
      const user = await this.databaseService.getUserById(userId);
      if (!user) {
        return false;
      }

      const digestData = await this.generateDigestData(userId);
      await this.emailService.sendDailyDigest(user.email, digestData);
      
      console.log(`📊 Daily digest sent to user ${userId}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to send digest to user ${userId}:`, error);
      return false;
    }
  }

  private async sendAllUserDigests(): Promise<{ sent: number; errors: number }> {
    try {
      const users = await this.databaseService.getAllUsers();
      let sent = 0;
      let errors = 0;

      for (const user of users) {
        try {
          await this.sendUserDigest(user.id);
          sent++;
        } catch (error) {
          console.error(`Failed to send digest to user ${user.id}:`, error);
          errors++;
        }
      }

      console.log(`📊 Batch digest sending completed: ${sent} sent, ${errors} errors`);
      return { sent, errors };
    } catch (error) {
      console.error('❌ Failed to send all user digests:', error);
      throw error;
    }
  }

  private async generateDigestData(userId: number) {
    const user = await this.databaseService.getUserById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    let activeProjects = 0;
    let newMatches = 0;

    if (user.role === 'client' && user.client_id) {
      const projects = await this.databaseService.getProjectsByClient(user.client_id);
      activeProjects = projects.filter(p => p.status === 'active').length;
      
      for (const project of projects) {
        const matches = await this.databaseService.getMatchesByProject(project.id);
        newMatches += matches.filter(m => {
          const created = new Date(m.created_at);
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          return created >= yesterday;
        }).length;
      }
    } else if (user.role === 'admin') {
      const allProjects = await this.databaseService.getAllProjects();
      activeProjects = allProjects.filter(p => p.status === 'active').length;
      
      newMatches = 0;
    }

    const violations = await this.findSLAViolations();
    
    return {
      activeProjects,
      newMatches,
      slaViolations: violations.length,
      recentActivity: [] 
    };
  }

  private async notifyNewMatches(project: Project, matches: Match[]): Promise<void> {
    try {
      const client = await this.databaseService.getClientById(project.client_id);
      if (!client) {
        return;
      }

      const vendorIds = matches.map(m => m.vendor_id);
      const vendors: Vendor[] = [];
      
      for (const vendorId of vendorIds) {
        const vendor = await this.databaseService.getVendorById(vendorId);
        if (vendor) {
          vendors.push(vendor);
        }
      }

      await this.emailService.sendMatchNotification(
        client.contact_email,
        project,
        matches,
        vendors
      );

      console.log(`📧 Match notification sent for project ${project.id}`);
    } catch (error) {
      console.error(`Failed to notify new matches for project ${project.id}:`, error);
    }
  }

  async getQueueStats(): Promise<Record<string, unknown>> {
    if (!this.isInitialized) {
      return { status: 'disabled' };
    }

    const waiting = await this.queue.getWaiting();
    const active = await this.queue.getActive();
    const completed = await this.queue.getCompleted();
    const failed = await this.queue.getFailed();

    return {
      status: 'active',
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length
    };
  }

  async shutdown(): Promise<void> {
    if (this.isInitialized && this.queue) {
      await this.queue.close();
      console.log('⏹️ Scheduler service shut down');
    }
  }
}

export default SchedulerService;
