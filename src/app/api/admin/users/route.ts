import { NextRequest, NextResponse } from 'next/server';
import DatabaseService from '@/services/databaseService';
import { withAuth } from '@/lib/middleware';
import AuthService from '@/lib/auth';

const dbService = new DatabaseService();

export const GET = withAuth(async () => {
  try {
    const users = await dbService.getAllUsers();
    
    
    const usersWithoutPasswords = users.map(user => ({
      id: user.id,
      email: user.email,
      role: user.role,
      client_id: user.client_id,
      created_at: user.created_at,
      updated_at: user.updated_at,
    }));

    return NextResponse.json({ success: true, data: usersWithoutPasswords });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to fetch users',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { email, password, role, client_id } = body;

    if (!email || !password || !role) {
      return NextResponse.json({
        success: false,
        message: 'email, password, and role are required'
      }, { status: 400 });
    }

    if (!['client', 'admin'].includes(role)) {
      return NextResponse.json({
        success: false,
        message: 'role must be either "client" or "admin"'
      }, { status: 400 });
    }

    if (role === 'client' && !client_id) {
      return NextResponse.json({
        success: false,
        message: 'client_id is required for client role'
      }, { status: 400 });
    }

    const passwordValidation = AuthService.validatePassword(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json({
        success: false,
        message: 'Password does not meet requirements',
        errors: passwordValidation.errors
      }, { status: 400 });
    }

    const existingUser = await dbService.getUserByEmail(email);
    if (existingUser) {
      return NextResponse.json({
        success: false,
        message: 'User with this email already exists'
      }, { status: 409 });
    }

    if (role === 'client') {
      const client = await dbService.getClientById(client_id);
      if (!client) {
        return NextResponse.json({
          success: false,
          message: 'Invalid client_id'
        }, { status: 400 });
      }
    }

    const hashedPassword = await AuthService.hashPassword(password);

    const user = await dbService.createUser({
      email,
      password: hashedPassword,
      role,
      client_id: role === 'client' ? client_id : undefined,
    });

    const userWithoutPassword = {
      id: user.id,
      email: user.email,
      role: user.role,
      client_id: user.client_id,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };

    return NextResponse.json({
      success: true,
      data: userWithoutPassword
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to create user',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });
