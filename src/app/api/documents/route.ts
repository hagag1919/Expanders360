import { NextRequest } from 'next/server';
import { withAuth } from '@/lib/middleware';
import DocumentService from '@/services/documentService';
import { CreateDocumentInput } from '@/types/database';

const documentService = new DocumentService();

export async function GET(request: NextRequest) {
  return withAuth(async (req, user) => {
    try {
      const url = new URL(req.url);
      const searchParams = url.searchParams;

      const query = {
        projectId: searchParams.get('projectId') ? parseInt(searchParams.get('projectId')!) : undefined,
        tags: searchParams.get('tags') ? searchParams.get('tags')!.split(',') : undefined,
        textSearch: searchParams.get('search') || undefined,
        uploadedBy: searchParams.get('uploadedBy') ? parseInt(searchParams.get('uploadedBy')!) : undefined,
        dateFrom: searchParams.get('dateFrom') ? new Date(searchParams.get('dateFrom')!) : undefined,
        dateTo: searchParams.get('dateTo') ? new Date(searchParams.get('dateTo')!) : undefined,
      };

      const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50;
      const skip = searchParams.get('skip') ? parseInt(searchParams.get('skip')!) : 0;

      if (user.role === 'client' && user.clientId) {

      }

      const documents = await documentService.searchDocuments(query, limit, skip);
      const total = await documentService.getDocumentsCount(query);

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            documents,
            total,
            limit,
            skip,
          },
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('GET /api/documents error:', error);
      return new Response(
        JSON.stringify({
          success: false,
          message: error instanceof Error ? error.message : 'Failed to search documents',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  })(request);
}

export async function POST(request: NextRequest) {
  return withAuth(async (req, user) => {
    try {
      const body = await req.json();
      
      const documentData: CreateDocumentInput = {
        projectId: body.projectId,
        title: body.title,
        content: body.content,
        tags: body.tags || [],
        uploadedBy: user.userId,
        metadata: body.metadata,
      };

      if (!documentData.projectId || !documentData.title || !documentData.content) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Missing required fields: projectId, title, content',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }


      const document = await documentService.createDocument(documentData);

      return new Response(
        JSON.stringify({
          success: true,
          data: document,
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('POST /api/documents error:', error);
      return new Response(
        JSON.stringify({
          success: false,
          message: error instanceof Error ? error.message : 'Failed to create document',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  })(request);
}
