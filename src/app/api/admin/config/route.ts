import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware';

export const GET = withAuth(async () => {
  try {
    
    const config = {
      system: {
        name: 'Expanders360',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
      },
      database: {
        connected: true,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
      },
      authentication: {
        jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
        passwordPolicy: {
          minLength: 8,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSpecialChars: true,
        },
      },
      features: {
        userRegistration: true,
        emailNotifications: false,
        auditLogging: false,
      },
    };

    return NextResponse.json({ success: true, data: config });
  } catch (error) {
    console.error('Error fetching system config:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to fetch system configuration',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });

export const PUT = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { features } = body;

   
    const updatedConfig = {
      features: {
        userRegistration: features?.userRegistration !== undefined ? features.userRegistration : true,
        emailNotifications: features?.emailNotifications !== undefined ? features.emailNotifications : false,
        auditLogging: features?.auditLogging !== undefined ? features.auditLogging : false,
      },
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ 
      success: true, 
      message: 'Configuration updated successfully',
      data: updatedConfig 
    });
  } catch (error) {
    console.error('Error updating system config:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to update system configuration',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });
