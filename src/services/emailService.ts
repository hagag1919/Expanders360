import nodemailer from 'nodemailer';
import { Project, Vendor, Match } from '@/types/database';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export interface RecentActivity {
  description: string;
  timestamp: string;
}

export interface NotificationData {
  type: 'match_created' | 'sla_expired' | 'project_status_changed' | 'daily_digest';
  recipient: string;
  data: Record<string, unknown>;
}

class EmailService {
  private transporter!: nodemailer.Transporter;
  private isConfigured: boolean = false;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const emailConfig = this.getEmailConfig();
    
    if (emailConfig) {
      this.transporter = nodemailer.createTransport(emailConfig);
      this.isConfigured = true;
    } else {
      // Mock transporter for development/testing
      console.warn('Email configuration not found, using mock transporter');
      this.transporter = nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true
      });
      this.isConfigured = false;
    }
  }

  private getEmailConfig(): EmailConfig | null {
    const {
      SMTP_HOST,
      SMTP_PORT,
      SMTP_SECURE,
      SMTP_USER,
      SMTP_PASS
    } = process.env;

    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
      return null;
    }

    return {
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT),
      secure: SMTP_SECURE === 'true',
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      }
    };
  }

  async sendMatchNotification(
    recipient: string, 
    project: Project, 
    matches: Match[], 
    vendors: Vendor[]
  ): Promise<boolean> {
    const vendorMap = new Map(vendors.map(v => [v.id, v]));
    const matchedVendors = matches.map(m => vendorMap.get(m.vendor_id)).filter(Boolean);

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Vendor Matches Found!</h2>
        <p>Hello,</p>
        <p>We've found ${matches.length} new vendor match(es) for your project:</p>
        
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 15px 0;">
          <h3 style="margin: 0 0 10px 0; color: #555;">Project Details</h3>
          <p><strong>Project ID:</strong> ${project.id}</p>
          <p><strong>Country:</strong> ${project.country}</p>
          <p><strong>Services Needed:</strong> ${project.services_needed.join(', ')}</p>
          <p><strong>Budget:</strong> ${project.budget ? `$${project.budget.toLocaleString()}` : 'Not specified'}</p>
          <p><strong>Status:</strong> ${project.status}</p>
        </div>

        <h3 style="color: #555;">Matched Vendors</h3>
        ${matchedVendors.map(vendor => `
          <div style="border: 1px solid #ddd; padding: 10px; margin: 10px 0; border-radius: 5px;">
            <h4 style="margin: 0 0 5px 0; color: #333;">${vendor!.name}</h4>
            <p><strong>Rating:</strong> ${vendor!.rating ? `${vendor!.rating}/5` : 'Not rated'}</p>
            <p><strong>Response SLA:</strong> ${vendor!.response_sla_hours} hours</p>
            <p><strong>Countries:</strong> ${vendor!.countries_supported.join(', ')}</p>
            <p><strong>Services:</strong> ${vendor!.services_offered.join(', ')}</p>
          </div>
        `).join('')}

        <div style="margin-top: 30px; padding: 15px; background: #e7f3ff; border-radius: 5px;">
          <p><strong>Next Steps:</strong></p>
          <ul>
            <li>Review the vendor matches in your dashboard</li>
            <li>Contact vendors that meet your requirements</li>
            <li>Compare proposals and make your selection</li>
          </ul>
        </div>

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #888; font-size: 12px;">
          This is an automated notification from Expanders360. 
          If you no longer wish to receive these notifications, please contact support.
        </p>
      </div>
    `;

    const textContent = `
New Vendor Matches Found!

We've found ${matches.length} new vendor match(es) for your project:

Project Details:
- Project ID: ${project.id}
- Country: ${project.country}
- Services Needed: ${project.services_needed.join(', ')}
- Budget: ${project.budget ? `$${project.budget.toLocaleString()}` : 'Not specified'}
- Status: ${project.status}

Matched Vendors:
${matchedVendors.map(vendor => `
- ${vendor!.name}
  Rating: ${vendor!.rating ? `${vendor!.rating}/5` : 'Not rated'}
  Response SLA: ${vendor!.response_sla_hours} hours
  Countries: ${vendor!.countries_supported.join(', ')}
  Services: ${vendor!.services_offered.join(', ')}
`).join('\n')}

Next Steps:
- Review the vendor matches in your dashboard
- Contact vendors that meet your requirements
- Compare proposals and make your selection
    `;

    return this.sendEmail({
      to: recipient,
      subject: `New Vendor Matches Found for Project ${project.id}`,
      text: textContent,
      html: htmlContent
    });
  }

  async sendSLAExpiredNotification(
    recipient: string,
    expiredVendors: (Vendor & { projectId: number; daysSinceMatch: number })[]
  ): Promise<boolean> {
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #d32f2f;">⚠️ SLA Alert: Vendor Response Times Exceeded</h2>
        <p>Hello,</p>
        <p>The following vendors have exceeded their response SLA times:</p>
        
        ${expiredVendors.map(vendor => `
          <div style="border: 1px solid #ffcdd2; background: #ffebee; padding: 15px; margin: 15px 0; border-radius: 5px;">
            <h3 style="margin: 0 0 10px 0; color: #d32f2f;">${vendor.name}</h3>
            <p><strong>Project ID:</strong> ${vendor.projectId}</p>
            <p><strong>Expected Response Time:</strong> ${vendor.response_sla_hours} hours</p>
            <p><strong>Days Since Match:</strong> ${vendor.daysSinceMatch} days</p>
            <p style="color: #d32f2f;"><strong>Status:</strong> SLA Exceeded</p>
          </div>
        `).join('')}

        <div style="margin-top: 30px; padding: 15px; background: #fff3e0; border-radius: 5px;">
          <p><strong>Recommended Actions:</strong></p>
          <ul>
            <li>Follow up directly with the vendors</li>
            <li>Consider alternative vendors for this project</li>
            <li>Review and update SLA requirements if needed</li>
            <li>Escalate to vendor management if necessary</li>
          </ul>
        </div>

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #888; font-size: 12px;">
          This is an automated SLA monitoring alert from Expanders360.
        </p>
      </div>
    `;

    return this.sendEmail({
      to: recipient,
      subject: `🚨 SLA Alert: ${expiredVendors.length} Vendor(s) Response Time Exceeded`,
      html: htmlContent
    });
  }

  async sendDailyDigest(
    recipient: string,
    data: {
      activeProjects: number;
      newMatches: number;
      slaViolations: number;
      recentActivity: RecentActivity[];
    }
  ): Promise<boolean> {
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">📊 Daily Expanders360 Digest</h2>
        <p>Hello,</p>
        <p>Here's your daily summary of platform activity:</p>
        
        <div style="display: flex; gap: 15px; margin: 20px 0;">
          <div style="flex: 1; background: #e3f2fd; padding: 15px; border-radius: 5px; text-align: center;">
            <h3 style="margin: 0; color: #1976d2; font-size: 24px;">${data.activeProjects}</h3>
            <p style="margin: 5px 0 0 0; color: #555;">Active Projects</p>
          </div>
          <div style="flex: 1; background: #e8f5e8; padding: 15px; border-radius: 5px; text-align: center;">
            <h3 style="margin: 0; color: #388e3c; font-size: 24px;">${data.newMatches}</h3>
            <p style="margin: 5px 0 0 0; color: #555;">New Matches</p>
          </div>
          <div style="flex: 1; background: ${data.slaViolations > 0 ? '#ffebee' : '#f3e5f5'}; padding: 15px; border-radius: 5px; text-align: center;">
            <h3 style="margin: 0; color: ${data.slaViolations > 0 ? '#d32f2f' : '#7b1fa2'}; font-size: 24px;">${data.slaViolations}</h3>
            <p style="margin: 5px 0 0 0; color: #555;">SLA Violations</p>
          </div>
        </div>

        ${data.recentActivity.length > 0 ? `
          <h3 style="color: #555;">Recent Activity</h3>
          <ul style="list-style: none; padding: 0;">
            ${data.recentActivity.map(activity => `
              <li style="background: #f5f5f5; padding: 10px; margin: 5px 0; border-radius: 3px;">
                ${activity.description}
                <span style="color: #888; font-size: 12px; float: right;">${activity.timestamp}</span>
              </li>
            `).join('')}
          </ul>
        ` : ''}

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #888; font-size: 12px;">
          This is your daily digest from Expanders360. 
          You can adjust notification preferences in your account settings.
        </p>
      </div>
    `;

    return this.sendEmail({
      to: recipient,
      subject: '📊 Your Daily Expanders360 Digest',
      html: htmlContent
    });
  }

  private async sendEmail(options: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
  }): Promise<boolean> {
    try {
      if (!this.isConfigured) {
        console.log('📧 Mock Email Sent:', {
          to: options.to,
          subject: options.subject,
          timestamp: new Date().toISOString(),
          provider: 'mock'
        });
        
        // Simulate email sending delay
        await new Promise(resolve => setTimeout(resolve, 100));
        return true;
      }

      const mailOptions = {
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        ...options
      };

      const info = await this.transporter.sendMail(mailOptions);

      console.log('✅ Email sent successfully:', {
        messageId: info.messageId,
        to: options.to,
        subject: options.subject,
        timestamp: new Date().toISOString(),
        provider: process.env.SMTP_HOST
      });
      
      return true;
    } catch (error) {
      console.error('❌ Failed to send email:', {
        to: options.to,
        subject: options.subject,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
      
      // Don't throw error - log it and return false
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.isConfigured) {
        console.log('📧 Email service running in mock mode');
        return true;
      }

      await this.transporter.verify();
      console.log('✅ SMTP connection verified');
      return true;
    } catch (error) {
      console.error('❌ SMTP connection failed:', error);
      return false;
    }
  }
}

export default EmailService;
