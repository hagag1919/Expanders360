import DatabaseService from './databaseService';
import DocumentService from './documentService';
import { VendorAnalytics, TopVendorsResponse, Project, Match, Vendor, DocumentMongo } from '@/types/database';

class AnalyticsService {
  private dbService: DatabaseService;
  private docService: DocumentService;

  constructor() {
    this.dbService = new DatabaseService();
    this.docService = new DocumentService();
  }

  async getTopVendorsByCountry(country: string, days: number = 30): Promise<TopVendorsResponse> {
    const vendors = await this.dbService.getTopVendorsByCountry(country, days);
    
    const projectIds = await this.dbService.getProjectIdsByCountry(country);
    
    const documentCounts = await this.docService.getDocumentCountByProject(projectIds);
    const documentCountMap = new Map(documentCounts.map(dc => [dc.projectId, dc.count]));
    
    const totalDocuments = documentCounts.reduce((sum, dc) => sum + dc.count, 0);
    
    const enhancedVendors: VendorAnalytics[] = vendors.map(vendor => ({
      ...vendor,
      documentCount: documentCountMap.get(vendor.vendorId) || 0,
    }));

    return {
      country,
      vendors: enhancedVendors,
      totalDocuments,
    };
  }

  async getAllCountriesAnalytics(days: number = 30): Promise<TopVendorsResponse[]> {
    const countries = await this.dbService.getAllCountries();
    
    const analytics = await Promise.all(
      countries.map(country => this.getTopVendorsByCountry(country, days))
    );

    return analytics;
  }

  async getProjectAnalytics(projectId: number): Promise<{
    project: Project | null;
    matches: Match[];
    documentCount: number;
    documents: DocumentMongo[];
  }> {
    const [project, matches, documents] = await Promise.all([
      this.dbService.getProjectById(projectId),
      this.dbService.getMatchesByProject(projectId),
      this.docService.getDocumentsByProject(projectId),
    ]);

    return {
      project,
      matches,
      documentCount: documents.length,
      documents: documents.slice(0, 10),
    };
  }

  async getVendorPerformanceMetrics(vendorId: number): Promise<{
    vendor: Vendor | null;
    avgMatchScore: number;
    totalMatches: number;
    countryCoverage: string[];
    recentMatchesTrend: Match[];
  }> {
    const vendor = await this.dbService.getVendorById(vendorId);
    
    if (!vendor) {
      throw new Error('Vendor not found');
    }

    return {
      vendor,
      avgMatchScore: 0, 
      totalMatches: 0, 
      countryCoverage: vendor.countries_supported,
      recentMatchesTrend: [], 
    };
  }

  async getSystemHealthMetrics(): Promise<{
    mysqlConnected: boolean;
    mongodbConnected: boolean;
    totalProjects: number;
    totalVendors: number;
    totalDocuments: number;
    totalMatches: number;
  }> {
    const [mysqlConnected, mongodbConnected] = await Promise.all([
      this.dbService.testConnection(),
      this.docService.testConnection(),
    ]);

    const [projects, vendors] = await Promise.all([
      this.dbService.getAllProjects(),
      this.dbService.getAllVendors(),
    ]);

    const totalDocuments = await this.docService.getDocumentsCount({});
    
    const totalMatches = 0;

    return {
      mysqlConnected,
      mongodbConnected,
      totalProjects: projects.length,
      totalVendors: vendors.length,
      totalDocuments,
      totalMatches,
    };
  }
}

export default AnalyticsService;
