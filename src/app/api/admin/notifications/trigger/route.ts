import { NextRequest, NextResponse } from 'next/server';
import NotificationService from '@/services/notificationService';
import SchedulerService from '@/services/schedulerService';

const notificationService = new NotificationService();
const schedulerService = new SchedulerService();

export async function POST(request: NextRequest) {
  try {
    const { action, ...params } = await request.json();

    switch (action) {
      case 'trigger_match_refresh':
        await notificationService.triggerMatchRefresh(params.projectId);
        return NextResponse.json({ 
          success: true, 
          message: `Match refresh ${params.projectId ? 'for project ' + params.projectId : 'for all active projects'} scheduled` 
        });

      case 'trigger_sla_check':
        const slaResult = await notificationService.triggerSLACheck();
        return NextResponse.json({ 
          success: true, 
          message: 'SLA check scheduled',
          result: slaResult 
        });

      case 'trigger_daily_digest':
        await notificationService.triggerDailyDigest(params.userId);
        return NextResponse.json({ 
          success: true, 
          message: `Daily digest ${params.userId ? 'for user ' + params.userId : 'for all users'} scheduled` 
        });

      case 'send_test_notifications':
        if (!params.email) {
          return NextResponse.json({ 
            success: false, 
            error: 'Email is required for test notifications' 
          }, { status: 400 });
        }
        
        const testResults = await notificationService.sendTestNotifications(params.email);
        return NextResponse.json({ 
          success: true, 
          message: 'Test notifications sent',
          results: testResults 
        });

      case 'get_queue_stats':
        const queueStats = await schedulerService.getQueueStats();
        return NextResponse.json({ 
          success: true, 
          queueStats 
        });

      case 'get_notification_status':
        const status = await notificationService.getStatus();
        return NextResponse.json({ 
          success: true, 
          status 
        });

      default:
        return NextResponse.json({ 
          success: false, 
          error: 'Invalid action' 
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Notification trigger error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    const status = await notificationService.getStatus();
    const queueStats = await schedulerService.getQueueStats();
    
    return NextResponse.json({
      success: true,
      notificationService: status,
      schedulerService: queueStats,
      availableActions: [
        'trigger_match_refresh',
        'trigger_sla_check', 
        'trigger_daily_digest',
        'send_test_notifications',
        'get_queue_stats',
        'get_notification_status'
      ]
    });
  } catch (error) {
    console.error('Notification status error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}
