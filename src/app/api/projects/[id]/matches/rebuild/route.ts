import { NextRequest } from 'next/server';
import { withAuth } from '@/lib/middleware';
import EnhancedDatabaseService from '@/services/enhancedDatabaseService';
import NotificationService from '@/services/notificationService';

const databaseService = new EnhancedDatabaseService();
const notificationService = new NotificationService();

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(async (req, user) => {
    try {
      const projectId = parseInt(params.id);

      if (isNaN(projectId)) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Invalid project ID',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const project = await databaseService.getProjectById(projectId);
      if (!project) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Project not found',
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (user.role === 'client') {
        if (user.clientId !== project.client_id) {
          return new Response(
            JSON.stringify({
              success: false,
              message: 'Access denied. You can only rebuild matches for your own projects',
            }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }

      const matches = await databaseService.rebuildProjectMatches(projectId);

      // Trigger notification for new matches
      if (matches.length > 0) {
        try {
          await notificationService.onMatchCreated(
            projectId, 
            matches.map(m => m.id)
          );
        } catch (notificationError) {
          console.warn('Failed to send match notification:', notificationError);
          // Don't fail the request if notification fails
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            projectId,
            matchesCreated: matches.length,
            matches: matches.slice(0, 10),
          },
          message: `Successfully rebuilt ${matches.length} matches for project ${projectId}`,
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('POST /api/projects/[id]/matches/rebuild error:', error);
      return new Response(
        JSON.stringify({
          success: false,
          message: error instanceof Error ? error.message : 'Failed to rebuild matches',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  })(request);
}
