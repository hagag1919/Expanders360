import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware';
import AnalyticsService from '@/services/analyticsService';

const analyticsService = new AnalyticsService();

export const GET = withAuth(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const country = searchParams.get('country');
    const days = parseInt(searchParams.get('days') || '30');

    if (!country) {
      return NextResponse.json({
        success: false,
        message: 'Country parameter is required'
      }, { status: 400 });
    }

    const analytics = await analyticsService.getTopVendorsByCountry(country, days);

    return NextResponse.json({
      success: true,
      data: analytics,
      message: `Top vendors analytics for ${country} (last ${days} days)`
    });

  } catch (error) {
    console.error('Error fetching top vendors analytics:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { days = 30, countries } = body;

    let analytics;
    
    if (countries && Array.isArray(countries)) {
      analytics = await Promise.all(
        countries.map((country: string) => 
          analyticsService.getTopVendorsByCountry(country, days)
        )
      );
    } else {
      analytics = await analyticsService.getAllCountriesAnalytics(days);
    }

    return NextResponse.json({
      success: true,
      data: analytics,
      message: `Top vendors analytics (last ${days} days)`
    });

  } catch (error) {
    console.error('Error fetching all countries analytics:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}, { adminOnly: true });
