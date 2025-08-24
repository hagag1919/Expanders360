import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware';
import NotificationService from '@/services/notificationService';

const notificationService = new NotificationService();

export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    if (user.role !== 'admin') {
      return NextResponse.json({
        success: false,
        message: 'Access denied. Admin role required.'
      }, { status: 403 });
    }

    const status = await notificationService.getStatus();

    return NextResponse.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Failed to get notification service status:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to get notification service status'
    }, { status: 500 });
  }
});

export const POST = withAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json();
    const { action, ...params } = body;

    if (!action) {
      return NextResponse.json({
        success: false,
        message: 'Action is required'
      }, { status: 400 });
    }

    let result;

    switch (action) {
      case 'test_notifications':
        const testEmail = params.email || user.email;
        result = await notificationService.sendTestNotifications(testEmail);
        break;

      case 'trigger_sla_check':
        if (user.role !== 'admin') {
          return NextResponse.json({
            success: false,
            message: 'Access denied. Admin role required.'
          }, { status: 403 });
        }
        result = await notificationService.triggerSLACheck();
        break;

      case 'trigger_match_refresh':
        if (user.role !== 'admin') {
          return NextResponse.json({
            success: false,
            message: 'Access denied. Admin role required.'
          }, { status: 403 });
        }
        await notificationService.triggerMatchRefresh(params.projectId);
        result = { message: 'Match refresh triggered' };
        break;

      case 'trigger_digest':
        if (user.role !== 'admin') {
          return NextResponse.json({
            success: false,
            message: 'Access denied. Admin role required.'
          }, { status: 403 });
        }
        await notificationService.triggerDailyDigest(params.userId);
        result = { message: 'Daily digest triggered' };
        break;

      default:
        return NextResponse.json({
          success: false,
          message: `Unknown action: ${action}`
        }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Failed to execute notification action:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to execute notification action'
    }, { status: 500 });
  }
});
