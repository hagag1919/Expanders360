import { NextRequest, NextResponse } from 'next/server';
import DatabaseService from '@/services/databaseService';
import { withAuth } from '@/lib/middleware';

const dbService = new DatabaseService();

export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    let projects;
    
    if (user.role === 'admin') {
      projects = await dbService.getAllProjects();
    } else if (user.role === 'client' && user.clientId) {
      projects = await dbService.getProjectsByClient(user.clientId);
    } else {
      return NextResponse.json({
        success: false,
        message: 'Access denied'
      }, { status: 403 });
    }
    
    return NextResponse.json({ success: true, data: projects });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to fetch projects',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
});

export const POST = withAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json();
    const { client_id, country, services_needed, budget, status } = body;

    if (!client_id || !country || !services_needed || !Array.isArray(services_needed)) {
      return NextResponse.json({
        success: false,
        message: 'client_id, country, and services_needed (array) are required'
      }, { status: 400 });
    }

    if (user.role === 'client') {
      if (user.clientId !== client_id) {
        return NextResponse.json({
          success: false,
          message: 'You can only create projects for your own client account'
        }, { status: 403 });
      }
    } else if (user.role === 'admin') {
      const client = await dbService.getClientById(client_id);
      if (!client) {
        return NextResponse.json({
          success: false,
          message: 'Invalid client_id'
        }, { status: 400 });
      }
    }

    const project = await dbService.createProject({
      client_id,
      country,
      services_needed,
      budget,
      status
    });

    return NextResponse.json({ success: true, data: project }, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to create project',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
});
