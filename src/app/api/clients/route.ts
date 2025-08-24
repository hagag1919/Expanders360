import { NextRequest, NextResponse } from 'next/server';
import DatabaseService from '@/services/databaseService';
import { withAuth } from '@/lib/middleware';

const dbService = new DatabaseService();

export const GET = withAuth(async () => {
  try {
    const clients = await dbService.getAllClients();
    return NextResponse.json({ success: true, data: clients });
  } catch (error) {
    console.error('Error fetching clients:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to fetch clients',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { company_name, contact_email } = body;

    if (!company_name || !contact_email) {
      return NextResponse.json({
        success: false,
        message: 'company_name and contact_email are required'
      }, { status: 400 });
    }

    const client = await dbService.createClient({
      company_name,
      contact_email
    });

    return NextResponse.json({ success: true, data: client }, { status: 201 });
  } catch (error) {
    console.error('Error creating client:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to create client',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });
