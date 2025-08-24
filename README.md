# 🌐 Expanders360 - Global Expansion Management Platform

A comprehensive enterprise solution for managing global expansion projects, vendor relationships, and international partnerships with intelligent matching algorithms and automated workflows.

## 🚀 Overview

Expanders360 is a production-ready Next.js application that streamlines global expansion efforts by providing intelligent project-vendor matching, cross-database analytics, automated notifications, and comprehensive document management. Built with enterprise-grade security and scalability in mind.

## ✨ Key Features

### 🎯 Intelligent Project-Vendor Matching

- **Smart Algorithm**: Advanced scoring system based on expertise overlap, location preferences, and SLA requirements
- **Real-time Updates**: Automatic match refresh with configurable intervals
- **Match Scoring**: Weighted scoring considering expertise alignment, geographic proximity, and vendor ratings

### 🔐 Enterprise Authentication & Authorization

- **JWT-based Security**: Stateless authentication with role-based access control
- **Multi-role System**: Client and Admin roles with granular permissions
- **Secure Password Handling**: Bcrypt encryption with industry-standard security practices

### 📊 Cross-Database Analytics

- **Dual Database Architecture**: MySQL for relational data, MongoDB for documents
- **Real-time Insights**: Top vendors by country, project success rates, and performance metrics
- **Custom Reporting**: Flexible analytics endpoints for business intelligence

### 📧 Automated Notification System

- **SMTP Integration**: Support for Gmail, SendGrid, Mailgun, and custom providers
- **Event-driven Alerts**: Match notifications, SLA violations, and status updates
- **Daily Digests**: Comprehensive platform activity summaries
- **Mock Mode**: Development-friendly email simulation

### ⏰ Background Job Processing

- **Redis-powered Queuing**: Bull queue for reliable background processing
- **Scheduled Tasks**: Automated match refresh, SLA monitoring, and digest generation
- **Manual Triggers**: API endpoints for immediate job execution
- **Queue Monitoring**: Real-time job tracking and statistics

### 📄 Document Management

- **MongoDB Storage**: Secure document upload and retrieval
- **Advanced Search**: Full-text search across documents and metadata
- **Tag System**: Flexible categorization and organization
- **Access Control**: Role-based document access restrictions

## 🛠️ Technology Stack

### Backend

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Authentication**: JWT with bcryptjs
- **Queue System**: Bull + Redis
- **Email**: Nodemailer with SMTP support

### Databases

- **Relational**: MySQL 8.0 for structured data
- **Document**: MongoDB for file storage and flexible schemas
- **Cache/Queue**: Redis for session management and job processing

### DevOps & Deployment

- **Containerization**: Docker with multi-service compose
- **Cloud Ready**: Configurations for Render, Railway, AWS ECS
- **Monitoring**: Health checks and connection monitoring
- **CI/CD**: Ready for automated deployment pipelines

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- MySQL 8.0
- MongoDB 6.0+
- Redis 7.0+

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd expanders360
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Environment Configuration**

   ```bash
   cp .env.example .env
   # Configure your database connections, JWT secrets, and SMTP settings
   ```

4. **Database Setup**

   ```bash
   npm run db:init  # Initialize MySQL schema and seed data
   ```

5. **Start with Docker (Recommended)**

   ```bash
   npm run docker:dev  # Development environment
   # or
   npm run docker:prod # Production environment
   ```

6. **Manual Development Setup**

   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:3000`

## 📋 Available Scripts

### Development

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build production application
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Docker Operations

- `npm run docker:dev` - Start development environment
- `npm run docker:prod` - Start production environment  
- `npm run docker:down` - Stop all containers
- `npm run docker:logs` - View application logs

### Database Management

- `npm run db:init` - Initialize MySQL schema and seed data
- `npm run db:seed` - Seed database with sample data

### Monitoring & Testing

- `npm run health:check` - Application health status
- `npm run notifications:test` - Test notification system
- `npm run queue:status` - Check background job queue
- `npm run setup:check` - Verify system configuration

## 🏗️ Architecture

### Database Schema

- **Clients**: User account management
- **Projects**: Global expansion initiatives
- **Vendors**: Service provider profiles
- **Matches**: Project-vendor relationships with scoring
- **Documents**: File storage with metadata (MongoDB)

### API Endpoints

#### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User authentication
- `GET /api/auth/profile` - User profile

#### Core Functionality

- `GET /api/projects` - List projects
- `GET /api/vendors` - List vendors  
- `POST /api/projects/[id]/matches/rebuild` - Refresh matches
- `GET /api/analytics/top-vendors` - Analytics data

#### Administration

- `GET /api/admin/users` - User management
- `POST /api/admin/notifications/trigger` - Manual notifications
- `GET /api/admin/config` - System configuration

#### Health & Monitoring

- `GET /api/health` - Application status
- `GET /api/health/connections` - Database connectivity

## 🚢 Deployment

### Docker Deployment

```bash
docker-compose up -d
```

### Cloud Platforms

#### Render.com

- Pre-configured `render.yaml`
- Automatic deployments from Git
- Managed databases and Redis

#### Railway

- One-click deployment with `railway.json`
- Built-in database provisioning
- Environment variable management

#### AWS ECS/Fargate

- Docker Compose compatible
- Auto-scaling and load balancing
- Integrated with AWS RDS and ElastiCache

### Environment Variables

```env
# Database Configuration
DATABASE_URL=mysql://user:password@localhost:3306/expanders360
MONGODB_URI=mongodb://localhost:27017/expanders360
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Email Configuration (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=noreply@expanders360.com

# Application
NODE_ENV=production
PORT=3000
```

## 📊 Monitoring & Analytics

### Health Monitoring

- Database connection status
- Redis connectivity
- Queue performance metrics
- API response times

### Business Analytics

- Top-performing vendors by country
- Project success rates
- Match accuracy metrics
- User engagement statistics

## 🔧 Configuration

### Notification Settings

- Match creation alerts
- SLA violation warnings  
- Daily activity digests
- Custom trigger endpoints

### Background Jobs

- Match refresh: Every 4 hours
- SLA monitoring: Every 6 hours
- Daily digests: 8:00 AM daily
- Custom scheduling available

### Security Features

- JWT token authentication
- Role-based access control
- Password encryption (bcrypt)
- Request rate limiting
- Input validation and sanitization

## 📝 API Documentation

Complete API documentation is available via the included Postman collection:

- Import `Expanders360_API_Collection.postman_collection.json`
- Includes all endpoints with examples
- Environment templates for different deployment stages

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary software. All rights reserved.

## 🆘 Support

For support and questions:

- Check the health endpoints: `/api/health`
- Review logs: `npm run docker:logs`
- Verify setup: `npm run setup:check`

---

Built with ❤️ for global expansion success
