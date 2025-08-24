import NotificationService from '@/services/notificationService';
import SchedulerService from '@/services/schedulerService';

let notificationService: NotificationService | null = null;
let schedulerService: SchedulerService | null = null;


export function initializeServices() {
  if (typeof window !== 'undefined') {
    return;
  }

  try {
    if (!notificationService) {
      notificationService = new NotificationService({
        enableEmail: process.env.ENABLE_EMAIL_NOTIFICATIONS !== 'false',
        enableScheduler: process.env.ENABLE_SCHEDULER !== 'false',
        immediateNotifications: process.env.IMMEDIATE_NOTIFICATIONS !== 'false'
      });
      
      console.log('📢 Notification service initialized');
    }

    if (!schedulerService) {
      schedulerService = new SchedulerService({
        redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
        enableScheduler: process.env.ENABLE_SCHEDULER !== 'false',
        dailyDigestTime: process.env.DAILY_DIGEST_CRON || '0 8 * * *',
        slaCheckInterval: process.env.SLA_CHECK_CRON || '0 */6 * * *',
        matchRefreshInterval: process.env.MATCH_REFRESH_CRON || '0 */4 * * *'
      });
      
      console.log('⏰ Scheduler service initialized');
    }
  } catch (error) {
    console.error('❌ Failed to initialize services:', error);
  }
}

export function getNotificationService(): NotificationService | null {
  return notificationService;
}


export function getSchedulerService(): SchedulerService | null {
  return schedulerService;
}


export async function shutdownServices() {
  try {
    if (notificationService) {
      await notificationService.shutdown();
      notificationService = null;
      console.log('📢 Notification service shutdown');
    }

    if (schedulerService) {
      await schedulerService.shutdown();
      schedulerService = null;
      console.log('⏰ Scheduler service shutdown');
    }
  } catch (error) {
    console.error('❌ Error during service shutdown:', error);
  }
}

if (typeof window === 'undefined' && process.env.NODE_ENV !== 'test') {
  initializeServices();
}

if (typeof window === 'undefined') {
  process.on('SIGTERM', async () => {
    console.log('Received SIGTERM, shutting down gracefully...');
    await shutdownServices();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('Received SIGINT, shutting down gracefully...');
    await shutdownServices();
    process.exit(0);
  });
}
