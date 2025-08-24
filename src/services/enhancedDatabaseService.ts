import DatabaseService from './databaseService';
import NotificationService from './notificationService';
import { CreateMatchInput, Match, CreateProjectInput, Project, ProjectStatus } from '@/types/database';

class EnhancedDatabaseService extends DatabaseService {
  private notificationService: NotificationService;

  constructor() {
    super();
    this.notificationService = new NotificationService();
  }


  async createProjectWithNotifications(projectData: CreateProjectInput): Promise<Project> {
    const project = await this.createProject(projectData);
    
    if (project.status === 'active') {
      try {
        await this.notificationService.triggerMatchRefresh(project.id);
      } catch (error) {
        console.error(`Failed to schedule match refresh for new project ${project.id}:`, error);
      }
    }

    return project;
  }

  async updateProjectStatus(projectId: number, newStatus: ProjectStatus): Promise<Project | null> {
    const project = await this.getProjectById(projectId);
    if (!project) {
      return null;
    }

    const oldStatus = project.status;
    
    const updatedProject = await this.updateProject(projectId, { status: newStatus });
    
    if (updatedProject && oldStatus !== newStatus) {
      try {
        await this.notificationService.onProjectStatusChanged(projectId, oldStatus, newStatus);
      } catch (error) {
        console.error(`Failed to send project status notification for project ${projectId}:`, error);
      }
    }

    return updatedProject;
  }

  async createMatchWithNotifications(matchData: CreateMatchInput): Promise<Match> {
    const match = await this.createMatch(matchData);
    
    try {
      await this.notificationService.onMatchCreated(matchData.project_id, [match.id]);
    } catch (error) {
      console.error(`Failed to send match notification for project ${matchData.project_id}:`, error);
    }

    return match;
  }

 
  async rebuildProjectMatchesWithNotifications(projectId: number): Promise<Match[]> {
    const oldMatches = await this.getMatchesByProject(projectId);
    const newMatches = await this.rebuildProjectMatches(projectId);
    
    if (newMatches.length > oldMatches.length) {
      const newMatchIds = newMatches
        .filter(newMatch => !oldMatches.find(oldMatch => oldMatch.vendor_id === newMatch.vendor_id))
        .map(match => match.id);
      
      if (newMatchIds.length > 0) {
        try {
          await this.notificationService.onMatchCreated(projectId, newMatchIds);
        } catch (error) {
          console.error(`Failed to send match notification for project ${projectId}:`, error);
        }
      }
    }

    return newMatches;
  }

 
  private async updateProject(id: number, updateData: Partial<CreateProjectInput>): Promise<Project | null> {
    const fields = Object.keys(updateData).map(key => {
      if (key === 'services_needed') {
        return `${key} = ?`;
      }
      return `${key} = ?`;
    }).join(', ');
    
    const values = Object.values(updateData).map(value => {
      if (Array.isArray(value)) {
        return JSON.stringify(value);
      }
      return value;
    });
    
    const sql = `UPDATE projects SET ${fields} WHERE id = ?`;
    await this.db.queryUpdate(sql, [...values, id]);
    
    return this.getProjectById(id);
  }

 
  getNotificationService(): NotificationService {
    return this.notificationService;
  }


  async shutdown(): Promise<void> {
    await this.notificationService.shutdown();
  }
}

export default EnhancedDatabaseService;
