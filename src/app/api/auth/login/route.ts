import { NextRequest, NextResponse } from 'next/server';
import DatabaseService from '@/services/databaseService';
import AuthService from '@/lib/auth';

const dbService = new DatabaseService();

export const POST = async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({
        success: false,
        message: 'email and password are required'
      }, { status: 400 });
    }

    const user = await dbService.getUserByEmail(email);
    if (!user) {
      return NextResponse.json({
        success: false,
        message: 'Invalid email or password'
      }, { status: 401 });
    }

    const isPasswordValid = await AuthService.comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      return NextResponse.json({
        success: false,
        message: 'Invalid email or password'
      }, { status: 401 });
    }

    const userWithoutPassword = {
      id: user.id,
      email: user.email,
      role: user.role,
      client_id: user.client_id,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };

    const token = AuthService.generateToken(userWithoutPassword);

    return NextResponse.json({
      success: true,
      data: {
        user: userWithoutPassword,
        token
      }
    });

  } catch (error) {
    console.error('Error logging in user:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to login',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
