import { NextRequest } from 'next/server';
import { AuthService, JWTPayload } from './auth';

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload;
}

export class AuthMiddleware {
 
  static authenticateRequest(request: NextRequest): JWTPayload {
    const authHeader = request.headers.get('authorization');
    const token = AuthService.extractTokenFromHeader(authHeader);
    
    if (!token) {
      throw new Error('Authorization token required');
    }
    
    return AuthService.verifyToken(token);
  }


  static requireRole(user: JWTPayload, requiredRole: 'client' | 'admin'): void {
    if (user.role !== requiredRole && user.role !== 'admin') {
      throw new Error(`Access denied. Required role: ${requiredRole}`);
    }
  }

  static requireClientAccess(user: JWTPayload, clientId: number): void {
    if (user.role === 'admin') {
      return;
    }
    
    if (user.role === 'client' && user.clientId === clientId) {
      return;
    }
    
    throw new Error('Access denied. You can only access your own resources');
  }

 
  static requireAdmin(user: JWTPayload): void {
    if (user.role !== 'admin') {
      throw new Error('Access denied. Admin role required');
    }
  }
}


export function withAuth(
  handler: (request: NextRequest, user: JWTPayload) => Promise<Response>,
  options?: {
    requiredRole?: 'client' | 'admin';
    adminOnly?: boolean;
  }
) {
  return async (request: NextRequest): Promise<Response> => {
    try {
      const user = AuthMiddleware.authenticateRequest(request);
      
      if (options?.adminOnly) {
        AuthMiddleware.requireAdmin(user);
      } else if (options?.requiredRole) {
        AuthMiddleware.requireRole(user, options.requiredRole);
      }
      
      return await handler(request, user);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authentication failed';
      return new Response(
        JSON.stringify({ success: false, message }),
        { 
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
  };
}

export default AuthMiddleware;
