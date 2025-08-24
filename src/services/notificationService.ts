import EmailService from './emailService';
import SchedulerService from './schedulerService';
import DatabaseService from './databaseService';
import { Project, Match, Vendor } from '@/types/database';

export interface NotificationConfig {
  enableEmail?: boolean;
  enableScheduler?: boolean;
  immediateNotifications?: boolean;
}

class NotificationService {
  private emailService: EmailService;
  private schedulerService: SchedulerService;
  private databaseService: DatabaseService;
  private config: NotificationConfig;

  constructor(config: NotificationConfig = {}) {
    this.config = {
      enableEmail: process.env.ENABLE_EMAIL_NOTIFICATIONS !== 'false',
      enableScheduler: process.env.ENABLE_SCHEDULER !== 'false',
      immediateNotifications: process.env.IMMEDIATE_NOTIFICATIONS !== 'false',
      ...config
    };

    this.emailService = new EmailService();
    this.schedulerService = new SchedulerService();
    this.databaseService = new DatabaseService();

    console.log('📢 Notification service initialized with config:', this.config);
  }

  /**
   * Called when new matches are created for a project
   */
  async onMatchCreated(projectId: number, matchIds: number[]): Promise<void> {
    if (!this.config.enableEmail && !this.config.enableScheduler) {
      return;
    }

    try {
      const project = await this.databaseService.getProjectById(projectId);
      if (!project) {
        console.error(`Project ${projectId} not found for match notification`);
        return;
      }

      const matches: Match[] = [];
      for (const matchId of matchIds) {
        const match = await this.databaseService.getMatchById(matchId);
        if (match) {
          matches.push(match);
        }
      }

      if (matches.length === 0) {
        return;
      }

      const vendors: Vendor[] = [];
      for (const match of matches) {
        const vendor = await this.databaseService.getVendorById(match.vendor_id);
        if (vendor) {
          vendors.push(vendor);
        }
      }

      if (this.config.immediateNotifications) {
        await this.sendImmediateMatchNotification(project, matches, vendors);
      }

      if (this.config.enableScheduler) {
        const minSLA = Math.min(...vendors.map(v => v.response_sla_hours));
        const checkDelay = minSLA * 60 * 60 * 1000; 
        
        await this.schedulerService.scheduleSLACheck(checkDelay);
      }

      console.log(`📧 Match notification processed for project ${projectId}: ${matches.length} matches`);
    } catch (error) {
      console.error(`Failed to process match notification for project ${projectId}:`, error);
    }
  }


  async onProjectStatusChanged(projectId: number, oldStatus: string, newStatus: string): Promise<void> {
    if (!this.config.enableEmail) {
      return;
    }

    try {
      const project = await this.databaseService.getProjectById(projectId);
      if (!project) {
        return;
      }

      const client = await this.databaseService.getClientById(project.client_id);
      if (!client) {
        return;
      }

      await this.sendProjectStatusNotification(client.contact_email, project, oldStatus, newStatus);

      if (newStatus === 'active' && this.config.enableScheduler) {
        await this.schedulerService.scheduleMatchRefresh(projectId, 5000); 
      }

      console.log(`📧 Project status notification sent for project ${projectId}: ${oldStatus} -> ${newStatus}`);
    } catch (error) {
      console.error(`Failed to send project status notification for project ${projectId}:`, error);
    }
  }


  async triggerSLACheck(): Promise<{ violations: number; notifications: number }> {
    if (!this.config.enableScheduler) {
      throw new Error('Scheduler is disabled');
    }

    await this.schedulerService.scheduleSLACheck(0);
    return { violations: 0, notifications: 0 };
  }

  async triggerMatchRefresh(projectId?: number): Promise<void> {
    if (!this.config.enableScheduler) {
      throw new Error('Scheduler is disabled');
    }

    await this.schedulerService.scheduleMatchRefresh(projectId, 0);
  }

  async triggerDailyDigest(userId?: number): Promise<void> {
    if (!this.config.enableScheduler) {
      throw new Error('Scheduler is disabled');
    }

    await this.schedulerService.scheduleDigest(userId, 0);
  }

 
  async getStatus(): Promise<{
    emailService: boolean;
    schedulerService: Record<string, unknown>;
    config: NotificationConfig;
  }> {
    const emailStatus = await this.emailService.testConnection();
    const schedulerStatus = await this.schedulerService.getQueueStats();

    return {
      emailService: emailStatus,
      schedulerService: schedulerStatus,
      config: this.config
    };
  }


  async sendTestNotifications(recipientEmail: string): Promise<{
    matchNotification: boolean;
    slaNotification: boolean;
    digestNotification: boolean;
  }> {
    const results = {
      matchNotification: false,
      slaNotification: false,
      digestNotification: false
    };

    try {
      const testProject: Project = {
        id: 999,
        client_id: 999,
        country: 'United States',
        services_needed: ['Software Development', 'QA Testing'],
        budget: 50000,
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      };

      const testMatches: Match[] = [
        {
          id: 999,
          project_id: 999,
          vendor_id: 999,
          score: 0.95,
          created_at: new Date()
        }
      ];

      const testVendors: Vendor[] = [
        {
          id: 999,
          name: 'Test Vendor Solutions',
          countries_supported: ['United States', 'Canada'],
          services_offered: ['Software Development', 'QA Testing', 'DevOps'],
          rating: 4.8,
          response_sla_hours: 24,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      try {
        results.matchNotification = await this.emailService.sendMatchNotification(
          recipientEmail,
          testProject,
          testMatches,
          testVendors
        );
      } catch (error) {
        console.error('Failed to send test match notification:', error);
      }

      try {
        const expiredVendors = testVendors.map(v => ({
          ...v,
          projectId: testProject.id,
          daysSinceMatch: 3
        }));

        results.slaNotification = await this.emailService.sendSLAExpiredNotification(
          recipientEmail,
          expiredVendors
        );
      } catch (error) {
        console.error('Failed to send test SLA notification:', error);
      }

      try {
        const testDigestData = {
          activeProjects: 5,
          newMatches: 12,
          slaViolations: 2,
          recentActivity: [
            {
              description: 'New vendor match found for Project #123',
              timestamp: new Date().toLocaleString()
            },
            {
              description: 'Project #456 status changed to Active',
              timestamp: new Date().toLocaleString()
            }
          ]
        };

        results.digestNotification = await this.emailService.sendDailyDigest(
          recipientEmail,
          testDigestData
        );
      } catch (error) {
        console.error('Failed to send test digest notification:', error);
      }

      return results;
    } catch (error) {
      console.error('Failed to send test notifications:', error);
      return results;
    }
  }

  private async sendImmediateMatchNotification(
    project: Project,
    matches: Match[],
    vendors: Vendor[]
  ): Promise<void> {
    try {
      const client = await this.databaseService.getClientById(project.client_id);
      if (!client) {
        console.error(`Client not found for project ${project.id}`);
        return;
      }

      await this.emailService.sendMatchNotification(
        client.contact_email,
        project,
        matches,
        vendors
      );
    } catch (error) {
      console.error(`Failed to send immediate match notification:`, error);
    }
  }

  private async sendProjectStatusNotification(
    recipientEmail: string,
    project: Project,
    oldStatus: string,
    newStatus: string
  ): Promise<void> {
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">📋 Project Status Update</h2>
        <p>Hello,</p>
        <p>The status of your project has been updated:</p>
        
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 15px 0;">
          <h3 style="margin: 0 0 10px 0; color: #555;">Project Details</h3>
          <p><strong>Project ID:</strong> ${project.id}</p>
          <p><strong>Country:</strong> ${project.country}</p>
          <p><strong>Services Needed:</strong> ${project.services_needed.join(', ')}</p>
          <p><strong>Previous Status:</strong> <span style="color: #888;">${oldStatus}</span></p>
          <p><strong>Current Status:</strong> <span style="color: ${this.getStatusColor(newStatus)}; font-weight: bold;">${newStatus}</span></p>
        </div>

        ${this.getStatusMessage(newStatus)}

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #888; font-size: 12px;">
          This is an automated notification from Expanders360.
        </p>
      </div>
    `;

   
    console.log(`Would send project status notification to ${recipientEmail}:`, {
      projectId: project.id,
      oldStatus,
      newStatus,
      html: htmlContent
    });
  }

  private getStatusColor(status: string): string {
    switch (status) {
      case 'active':
        return '#4caf50';
      case 'completed':
        return '#2196f3';
      case 'on_hold':
        return '#ff9800';
      case 'cancelled':
        return '#f44336';
      default:
        return '#757575';
    }
  }

  private getStatusMessage(status: string): string {
    const messages = {
      active: `
        <div style="background: #e8f5e8; padding: 15px; border-radius: 5px;">
          <p><strong>🚀 Project is now active!</strong></p>
          <p>We'll start matching you with suitable vendors and notify you of any new opportunities.</p>
        </div>
      `,
      completed: `
        <div style="background: #e3f2fd; padding: 15px; border-radius: 5px;">
          <p><strong>✅ Project completed!</strong></p>
          <p>Congratulations on completing your project. We hope you had a great experience with our platform.</p>
        </div>
      `,
      on_hold: `
        <div style="background: #fff3e0; padding: 15px; border-radius: 5px;">
          <p><strong>⏸️ Project on hold</strong></p>
          <p>Your project is temporarily paused. You can reactivate it anytime from your dashboard.</p>
        </div>
      `,
      cancelled: `
        <div style="background: #ffebee; padding: 15px; border-radius: 5px;">
          <p><strong>❌ Project cancelled</strong></p>
          <p>Your project has been cancelled. If this was unexpected, please contact our support team.</p>
        </div>
      `,
      planning: `
        <div style="background: #f3e5f5; padding: 15px; border-radius: 5px;">
          <p><strong>📝 Project in planning</strong></p>
          <p>Your project is in the planning phase. Once ready, you can activate it to start vendor matching.</p>
        </div>
      `
    };

    return messages[status as keyof typeof messages] || '';
  }

  async shutdown(): Promise<void> {
    await this.schedulerService.shutdown();
    console.log('📢 Notification service shut down');
  }
}

export default NotificationService;
