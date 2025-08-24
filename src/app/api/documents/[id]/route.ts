import { NextRequest } from 'next/server';
import { withAuth } from '@/lib/middleware';
import DocumentService from '@/services/documentService';

const documentService = new DocumentService();

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(async (req, user) => {
    try {
      const document = await documentService.getDocumentById(params.id);

      if (!document) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Document not found',
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }

     

      return new Response(
        JSON.stringify({
          success: true,
          data: document,
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('GET /api/documents/[id] error:', error);
      return new Response(
        JSON.stringify({
          success: false,
          message: error instanceof Error ? error.message : 'Failed to get document',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  })(request);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(async (req, user) => {
    try {
      const body = await req.json();

      const existingDocument = await documentService.getDocumentById(params.id);
      if (!existingDocument) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Document not found',
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }


      const updateData = {
        title: body.title,
        content: body.content,
        tags: body.tags,
        metadata: body.metadata,
      };

      const updatedDocument = await documentService.updateDocument(params.id, updateData);

      if (!updatedDocument) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Failed to update document',
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: updatedDocument,
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('PUT /api/documents/[id] error:', error);
      return new Response(
        JSON.stringify({
          success: false,
          message: error instanceof Error ? error.message : 'Failed to update document',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  })(request);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(async (req, user) => {
    try {
      const existingDocument = await documentService.getDocumentById(params.id);
      if (!existingDocument) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Document not found',
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }



      const success = await documentService.deleteDocument(params.id);

      if (!success) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Failed to delete document',
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Document deleted successfully',
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('DELETE /api/documents/[id] error:', error);
      return new Response(
        JSON.stringify({
          success: false,
          message: error instanceof Error ? error.message : 'Failed to delete document',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  })(request);
}
