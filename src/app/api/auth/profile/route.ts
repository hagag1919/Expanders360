import { NextRequest, NextResponse } from 'next/server';
import DatabaseService from '@/services/databaseService';
import { withAuth } from '@/lib/middleware';
import { AuthenticatedUser } from '@/types/database';

const dbService = new DatabaseService();

export const GET = withAuth(async (request: NextRequest, user: AuthenticatedUser) => {
  try {
    const currentUser = await dbService.getUserById(user.userId);
    if (!currentUser) {
      return NextResponse.json({
        success: false,
        message: 'User not found'
      }, { status: 404 });
    }

    const userWithoutPassword = {
      id: currentUser.id,
      email: currentUser.email,
      role: currentUser.role,
      client_id: currentUser.client_id,
      created_at: currentUser.created_at,
      updated_at: currentUser.updated_at,
    };

    let clientDetails = null;
    if (currentUser.role === 'client' && currentUser.client_id) {
      clientDetails = await dbService.getClientById(currentUser.client_id);
    }

    return NextResponse.json({
      success: true,
      data: {
        user: userWithoutPassword,
        client: clientDetails
      }
    });

  } catch (error) {
    console.error('Error getting user profile:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to get user profile',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
});
