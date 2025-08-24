import { NextRequest, NextResponse } from 'next/server';
import DatabaseService from '@/services/databaseService';
import { withAuth } from '@/lib/middleware';

const dbService = new DatabaseService();

export const GET = withAuth(async () => {
  try {
    const vendors = await dbService.getAllVendors();
    return NextResponse.json({ success: true, data: vendors });
  } catch (error) {
    console.error('Error fetching vendors:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to fetch vendors',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { name, countries_supported, services_offered, rating, response_sla_hours } = body;

    if (!name || !countries_supported || !services_offered || !response_sla_hours) {
      return NextResponse.json({
        success: false,
        message: 'name, countries_supported, services_offered, and response_sla_hours are required'
      }, { status: 400 });
    }

    if (!Array.isArray(countries_supported) || !Array.isArray(services_offered)) {
      return NextResponse.json({
        success: false,
        message: 'countries_supported and services_offered must be arrays'
      }, { status: 400 });
    }

    const vendor = await dbService.createVendor({
      name,
      countries_supported,
      services_offered,
      rating,
      response_sla_hours
    });

    return NextResponse.json({ success: true, data: vendor }, { status: 201 });
  } catch (error) {
    console.error('Error creating vendor:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to create vendor',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });
