import { NextResponse } from 'next/server';
import DatabaseService from '@/services/databaseService';
import EmailService from '@/services/emailService';

export async function GET() {
  try {
    const databaseService = new DatabaseService();
    const emailService = new EmailService();
    
    let databaseStatus = false;
    try {
      await databaseService.testConnection();
      databaseStatus = true;
    } catch (error) {
      console.error('Database health check failed:', error);
    }

    let emailStatus = false;
    try {
      emailStatus = await emailService.testConnection();
    } catch (error) {
      console.error('Email health check failed:', error);
    }

    const isHealthy = databaseStatus; 
    
    const healthStatus = {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      services: {
        database: {
          status: databaseStatus ? 'connected' : 'disconnected',
          type: 'mysql'
        },
        email: {
          status: emailStatus ? 'connected' : 'mock/disconnected',
          configured: !!process.env.SMTP_HOST
        },
        queue: {
          status: process.env.REDIS_URL ? 'configured' : 'not_configured',
          enabled: process.env.ENABLE_SCHEDULER !== 'false'
        },
        notifications: {
          email_enabled: process.env.ENABLE_EMAIL_NOTIFICATIONS !== 'false',
          scheduler_enabled: process.env.ENABLE_SCHEDULER !== 'false',
          immediate_enabled: process.env.IMMEDIATE_NOTIFICATIONS !== 'false'
        }
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage()
    };

    return NextResponse.json(healthStatus, {
      status: isHealthy ? 200 : 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
  } catch (error) {
    console.error('Health check error:', error);
    
    return NextResponse.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    }, {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
  }
}
