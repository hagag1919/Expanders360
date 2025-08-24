export interface Client {
  id: number;
  company_name: string;
  contact_email: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateClientInput {
  company_name: string;
  contact_email: string;
}

export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';

export interface Project {
  id: number;
  client_id: number;
  country: string;
  services_needed: string[];
  budget?: number;
  status: ProjectStatus;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProjectInput {
  client_id: number;
  country: string;
  services_needed: string[];
  budget?: number;
  status?: ProjectStatus;
}

export interface Vendor {
  id: number;
  name: string;
  countries_supported: string[]; 
  services_offered: string[];
  rating?: number;
  response_sla_hours: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateVendorInput {
  name: string;
  countries_supported: string[];
  services_offered: string[];
  rating?: number;
  response_sla_hours: number;
}

export interface Match {
  id: number;
  project_id: number;
  vendor_id: number;
  score?: number;
  created_at: Date;
}

export interface CreateMatchInput {
  project_id: number;
  vendor_id: number;
  score?: number;
}

export type UserRole = 'client' | 'admin';

export interface User {
  id: number;
  email: string;
  password_hash: string;
  role: UserRole;
  client_id?: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserInput {
  email: string;
  password: string;
  role: UserRole;
  client_id?: number;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: Omit<User, 'password_hash'>;
  token: string;
}

export interface AuthenticatedUser {
  userId: number;
  email: string;
  role: UserRole;
  client_id?: number;
}

export interface DocumentMongo {
  _id?: string;
  projectId: number;
  title: string;
  content: string;
  tags: string[];
  uploadedBy: number;
  uploadedAt: Date;
  updatedAt: Date;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    originalName?: string;
  };
}

export interface CreateDocumentInput {
  projectId: number;
  title: string;
  content: string;
  tags: string[];
  uploadedBy: number;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    originalName?: string;
  };
}

export interface DocumentSearchQuery {
  projectId?: number;
  tags?: string[];
  textSearch?: string;
  uploadedBy?: number;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface MatchWithDetails extends Match {
  vendor_name?: string;
  vendor_rating?: number;
  services_overlap?: number;
  sla_weight?: number;
}

export interface VendorAnalytics {
  vendorId: number;
  vendorName: string;
  country: string;
  avgMatchScore: number;
  totalMatches: number;
  documentCount: number;
}

export interface TopVendorsResponse {
  country: string;
  vendors: VendorAnalytics[];
  totalDocuments: number;
}
