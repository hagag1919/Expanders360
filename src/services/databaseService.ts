import DatabaseConnection from '@/lib/database';
import {
  Client,
  CreateClientInput,
  Project,
  CreateProjectInput,
  Vendor,
  CreateVendorInput,
  Match,
  CreateMatchInput,
  User,
  CreateUserInput,
  VendorAnalytics,
} from '@/types/database';
import type { RowDataPacket } from 'mysql2';

interface ClientRow extends RowDataPacket, Client {}
interface ProjectRow extends RowDataPacket, Omit<Project, 'services_needed'> {
  services_needed: string;
}
interface VendorRow extends RowDataPacket, Omit<Vendor, 'countries_supported' | 'services_offered'> {
  countries_supported: string; 
  services_offered: string;
}
interface MatchRow extends RowDataPacket, Match {}
interface UserRow extends RowDataPacket, User {}

class DatabaseService {
  protected db: DatabaseConnection;

  constructor() {
    this.db = DatabaseConnection.getInstance();
  }

  private parseServicesNeeded(servicesNeeded: string | string[] | unknown): string[] {
    if (typeof servicesNeeded === 'string') {
      try {
        return JSON.parse(servicesNeeded);
      } catch {
        return servicesNeeded.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
      }
    } else if (Array.isArray(servicesNeeded)) {
      return servicesNeeded;
    } else {
      return [];
    }
  }

  
  async createClient(clientData: CreateClientInput): Promise<Client> {
    const sql = `
      INSERT INTO clients (company_name, contact_email)
      VALUES (?, ?)
    `;
    const result = await this.db.queryInsert(sql, [
      clientData.company_name,
      clientData.contact_email,
    ]);
    
    const clientId = result.insertId;
    const client = await this.getClientById(clientId);
    if (!client) {
      throw new Error('Failed to create client');
    }
    return client;
  }

  async getClientById(id: number): Promise<Client | null> {
    const sql = 'SELECT * FROM clients WHERE id = ?';
    const results = await this.db.querySelect<ClientRow>(sql, [id]);
    return results[0] || null;
  }

  async getAllClients(): Promise<Client[]> {
    const sql = 'SELECT * FROM clients ORDER BY created_at DESC';
    return await this.db.querySelect<ClientRow>(sql);
  }

  async updateClient(id: number, updateData: Partial<CreateClientInput>): Promise<Client | null> {
    const fields = Object.keys(updateData).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updateData);
    
    const sql = `UPDATE clients SET ${fields} WHERE id = ?`;
    await this.db.queryUpdate(sql, [...values, id]);
    
    return this.getClientById(id);
  }

  async deleteClient(id: number): Promise<boolean> {
    const sql = 'DELETE FROM clients WHERE id = ?';
    const result = await this.db.queryDelete(sql, [id]);
    return result.affectedRows > 0;
  }

  
  async createProject(projectData: CreateProjectInput): Promise<Project> {
    const sql = `
      INSERT INTO projects (client_id, country, services_needed, budget, status)
      VALUES (?, ?, ?, ?, ?)
    `;
    const result = await this.db.queryInsert(sql, [
      projectData.client_id,
      projectData.country,
      JSON.stringify(projectData.services_needed),
      projectData.budget || null,
      projectData.status || 'planning',
    ]);
    
    const projectId = result.insertId;
    const project = await this.getProjectById(projectId);
    if (!project) {
      throw new Error('Failed to create project');
    }
    return project;
  }

  async getProjectById(id: number): Promise<Project | null> {
    const sql = 'SELECT * FROM projects WHERE id = ?';
    const results = await this.db.querySelect<ProjectRow>(sql, [id]);
    const project = results[0];
    
    if (project) {
      return {
        ...project,
        services_needed: this.parseServicesNeeded(project.services_needed),
      };
    }
    
    return null;
  }

  async getAllProjects(): Promise<Project[]> {
    const sql = 'SELECT * FROM projects ORDER BY created_at DESC';
    const projects = await this.db.querySelect<ProjectRow>(sql);
    
    
    return projects.map((project: ProjectRow) => ({
      ...project,
      services_needed: this.parseServicesNeeded(project.services_needed),
    }));
  }

  async getProjectsByClient(clientId: number): Promise<Project[]> {
    const sql = 'SELECT * FROM projects WHERE client_id = ? ORDER BY created_at DESC';
    const projects = await this.db.querySelect<ProjectRow>(sql, [clientId]);
    
    return projects.map((project: ProjectRow) => ({
      ...project,
      services_needed: this.parseServicesNeeded(project.services_needed),
    }));
  }

  
  async createVendor(vendorData: CreateVendorInput): Promise<Vendor> {
    const sql = `
      INSERT INTO vendors (name, countries_supported, services_offered, rating, response_sla_hours)
      VALUES (?, ?, ?, ?, ?)
    `;
    const result = await this.db.queryInsert(sql, [
      vendorData.name,
      JSON.stringify(vendorData.countries_supported),
      JSON.stringify(vendorData.services_offered),
      vendorData.rating || null,
      vendorData.response_sla_hours,
    ]);
    
    const vendorId = result.insertId;
    const vendor = await this.getVendorById(vendorId);
    if (!vendor) {
      throw new Error('Failed to create vendor');
    }
    return vendor;
  }

  async getVendorById(id: number): Promise<Vendor | null> {
    const sql = 'SELECT * FROM vendors WHERE id = ?';
    const results = await this.db.querySelect<VendorRow>(sql, [id]);
    const vendor = results[0];
    
    if (vendor) {
      
      return {
        ...vendor,
        countries_supported: JSON.parse(vendor.countries_supported),
        services_offered: JSON.parse(vendor.services_offered),
      };
    }
    
    return null;
  }

  async getAllVendors(): Promise<Vendor[]> {
    const sql = 'SELECT * FROM vendors ORDER BY rating DESC';
    const vendors = await this.db.querySelect<VendorRow>(sql);
    
    return vendors.map((vendor: VendorRow) => ({
      ...vendor,
      countries_supported: JSON.parse(vendor.countries_supported),
      services_offered: JSON.parse(vendor.services_offered),
    }));
  }

  
  async createMatch(matchData: CreateMatchInput): Promise<Match> {
    const sql = `
      INSERT INTO matches (project_id, vendor_id, score)
      VALUES (?, ?, ?)
    `;
    const result = await this.db.queryInsert(sql, [
      matchData.project_id,
      matchData.vendor_id,
      matchData.score || null,
    ]);
    
    const matchId = result.insertId;
    const match = await this.getMatchById(matchId);
    if (!match) {
      throw new Error('Failed to create match');
    }
    return match;
  }

  async getMatchById(id: number): Promise<Match | null> {
    const sql = 'SELECT * FROM matches WHERE id = ?';
    const results = await this.db.querySelect<MatchRow>(sql, [id]);
    return results[0] || null;
  }

  async getMatchesByProject(projectId: number): Promise<Match[]> {
    const sql = `
      SELECT m.*, v.name as vendor_name, v.rating as vendor_rating
      FROM matches m
      JOIN vendors v ON m.vendor_id = v.id
      WHERE m.project_id = ?
      ORDER BY m.score DESC
    `;
    return await this.db.querySelect<MatchRow>(sql, [projectId]);
  }

  async findMatchingVendors(projectId: number): Promise<(Vendor & { project_country: string; project_services: string[] })[]> {
    const sql = `
      SELECT 
        v.*,
        p.country as project_country,
        p.services_needed as project_services
      FROM vendors v
      CROSS JOIN projects p
      WHERE p.id = ?
        AND JSON_CONTAINS(v.countries_supported, JSON_QUOTE(p.country))
        AND EXISTS (
          SELECT 1 
          FROM JSON_TABLE(p.services_needed, '$[*]' COLUMNS (service VARCHAR(255) PATH '$')) ps
          WHERE JSON_CONTAINS(v.services_offered, JSON_QUOTE(ps.service))
        )
      ORDER BY v.rating DESC
    `;
    
    const vendors = await this.db.querySelect<VendorRow & { project_country: string; project_services: string }>(sql, [projectId]);
    
    return vendors.map((vendor: VendorRow & { project_country: string; project_services: string }) => ({
      ...vendor,
      countries_supported: JSON.parse(vendor.countries_supported),
      services_offered: JSON.parse(vendor.services_offered),
      project_services: JSON.parse(vendor.project_services),
    }));
  }

  async calculateMatchScore(projectId: number, vendorId: number): Promise<number> {
    const project = await this.getProjectById(projectId);
    const vendor = await this.getVendorById(vendorId);
    
    if (!project || !vendor) {
      throw new Error('Project or vendor not found');
    }

    if (!vendor.countries_supported.includes(project.country)) {
      return 0;
    }

    const projectServices = new Set(project.services_needed);
    const vendorServices = new Set(vendor.services_offered);
    const overlap = [...projectServices].filter(service => vendorServices.has(service));
    const servicesOverlap = overlap.length;

    if (servicesOverlap === 0) {
      return 0;
    }

    const rating = vendor.rating || 0;
    const slaWeight = Math.max(0, 10 - (vendor.response_sla_hours / 24));     
    const score = (servicesOverlap * 2) + rating + slaWeight;
    return Math.min(100, Math.max(0, score));
  }

  async upsertMatch(projectId: number, vendorId: number, score?: number): Promise<Match> {
    const calculatedScore = score !== undefined ? score : await this.calculateMatchScore(projectId, vendorId);
    
    const sql = `
      INSERT INTO matches (project_id, vendor_id, score)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
      score = VALUES(score),
      created_at = CURRENT_TIMESTAMP
    `;
    
    await this.db.queryInsert(sql, [projectId, vendorId, calculatedScore]);
    
    const results = await this.db.querySelect<MatchRow>('SELECT * FROM matches WHERE project_id = ? AND vendor_id = ?', [projectId, vendorId]);
    return results[0];
  }

  async rebuildProjectMatches(projectId: number): Promise<Match[]> {
    await this.db.queryDelete('DELETE FROM matches WHERE project_id = ?', [projectId]);
    
    const matchingVendors = await this.findMatchingVendors(projectId);
    
    const matches: Match[] = [];
    for (const vendor of matchingVendors) {
      const score = await this.calculateMatchScore(projectId, vendor.id);
      if (score > 0) {
        const match = await this.upsertMatch(projectId, vendor.id, score);
        matches.push(match);
      }
    }
    
    return matches.sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  async getTopVendorsByCountry(country: string, days: number = 30): Promise<VendorAnalytics[]> {
    const sql = `
      SELECT 
        v.id as vendor_id,
        v.name as vendor_name,
        v.rating,
        AVG(m.score) as avg_match_score,
        COUNT(m.id) as total_matches,
        p.country
      FROM vendors v
      JOIN matches m ON v.id = m.vendor_id
      JOIN projects p ON m.project_id = p.id
      WHERE p.country = ?
        AND m.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY v.id, v.name, v.rating, p.country
      ORDER BY avg_match_score DESC, total_matches DESC
      LIMIT 3
    `;
    
    interface VendorAnalyticsRow extends RowDataPacket {
      vendor_id: number;
      vendor_name: string;
      rating: number;
      avg_match_score: number;
      total_matches: number;
      country: string;
    }
    
    const results = await this.db.querySelect<VendorAnalyticsRow>(sql, [country, days]);
    return results.map(row => ({
      vendorId: row.vendor_id,
      vendorName: row.vendor_name,
      country: row.country,
      avgMatchScore: row.avg_match_score,
      totalMatches: row.total_matches,
      documentCount: 0, 
    }));
  }

  async getAllCountries(): Promise<string[]> {
    interface CountryRow extends RowDataPacket {
      country: string;
    }
    
    const sql = 'SELECT DISTINCT country FROM projects ORDER BY country';
    const results = await this.db.querySelect<CountryRow>(sql);
    return results.map(row => row.country);
  }

  async getProjectIdsByCountry(country: string): Promise<number[]> {
    interface ProjectIdRow extends RowDataPacket {
      id: number;
    }
    
    const sql = 'SELECT id FROM projects WHERE country = ?';
    const results = await this.db.querySelect<ProjectIdRow>(sql, [country]);
    return results.map(row => row.id);
  }

  async createUser(userData: CreateUserInput): Promise<User> {
    const sql = `
      INSERT INTO users (email, password_hash, role, client_id)
      VALUES (?, ?, ?, ?)
    `;
    const result = await this.db.queryInsert(sql, [
      userData.email,
      userData.password,
      userData.role,
      userData.client_id || null,
    ]);
    
    const userId = result.insertId;
    const user = await this.getUserById(userId);
    if (!user) {
      throw new Error('Failed to create user');
    }
    return user;
  }

  async getUserById(id: number): Promise<User | null> {
    const sql = 'SELECT * FROM users WHERE id = ?';
    const results = await this.db.querySelect<UserRow>(sql, [id]);
    return results[0] || null;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const sql = 'SELECT * FROM users WHERE email = ?';
    const results = await this.db.querySelect<UserRow>(sql, [email]);
    return results[0] || null;
  }

  async getAllUsers(): Promise<User[]> {
    const sql = 'SELECT * FROM users ORDER BY created_at DESC';
    return await this.db.querySelect<UserRow>(sql);
  }

  async updateUser(id: number, updateData: Partial<CreateUserInput>): Promise<User | null> {
    const fields = Object.keys(updateData).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updateData);
    
    const sql = `UPDATE users SET ${fields} WHERE id = ?`;
    await this.db.queryUpdate(sql, [...values, id]);
    
    return this.getUserById(id);
  }

  async deleteUser(id: number): Promise<boolean> {
    const sql = 'DELETE FROM users WHERE id = ?';
    const result = await this.db.queryDelete(sql, [id]);
    return result.affectedRows > 0;
  }

  async getUsersByRole(role: 'client' | 'admin'): Promise<User[]> {
    const sql = 'SELECT * FROM users WHERE role = ? ORDER BY created_at DESC';
    return await this.db.querySelect<UserRow>(sql, [role]);
  }

  async testConnection(): Promise<boolean> {
    return await this.db.testConnection();
  }
}

export default DatabaseService;
