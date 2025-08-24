# Expanders360 - Vendor Matching Platform

A comprehensive vendor matching platform with automated notifications, scheduling, and real-time analytics.

## 🚀 Features

- **Vendor Matching**: Intelligent vendor-project matching based on location, services, and requirements
- **Email Notifications**: Automated email notifications for new matches and SLA violations
- **Scheduled Jobs**: Daily match refresh, SLA monitoring, and digest emails
- **Real-time Analytics**: Track project status, vendor performance, and match quality
- **Multi-database**: MySQL for relational data, MongoDB for documents and analytics
- **Queue Management**: Redis-powered job queue with Bull for reliable background processing

## 📋 Prerequisites

- Node.js 18+ 
- Docker and Docker Compose
- Redis (for job queue)
- MySQL 8.0+ 
- MongoDB 7+

## 🛠️ Quick Start with Docker

### 1. Clone and Setup

```bash
git clone <repository-url>
cd expanders360
cp .example.env .env
```

### 2. Configure Environment

Edit `.env` file with your settings:

```bash
# Required for email notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=your-email@gmail.com

# Strong JWT secret (min 32 characters)
JWT_SECRET=your_super_secret_jwt_key_here_minimum_32_characters

# Database passwords
DB_PASSWORD=your_mysql_password
```

### 3. Start with Docker Compose

**Development:**
```bash
docker-compose -f docker-compose.dev.yml up --build
```

**Production:**
```bash
docker-compose up --build -d
```

The application will be available at:
- **App**: http://localhost:3000
- **Redis Commander**: http://localhost:8081 (dev only)
- **MySQL**: localhost:3306
- **MongoDB**: localhost:27017

## 🔧 Manual Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Setup

**MySQL:**
```bash
# Create database and tables
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

**MongoDB:**
```bash
# Run initialization script
mongosh expanders360 database/mongo-init.js
```

### 3. Start Services

```bash
# Start Redis
redis-server

# Start the application
npm run dev
```

## 📧 Email Configuration

### Gmail Setup

1. Enable 2FA on your Gmail account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
3. Use the app password in `SMTP_PASS`

### Other Email Providers

**SendGrid:**
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key
```

**Mailgun:**
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=your_mailgun_username
SMTP_PASS=your_mailgun_password
```

## 🔄 Scheduled Jobs

The platform runs several automated jobs:

- **Match Refresh**: Every 4 hours - Rebuilds matches for active projects
- **SLA Check**: Every 6 hours - Checks for vendor response SLA violations
- **Daily Digest**: Daily at 8 AM - Sends summary emails to users

### Configure Job Schedules

Modify cron expressions in `.env`:

```env
DAILY_DIGEST_CRON=0 8 * * *      # 8 AM daily
SLA_CHECK_CRON=0 */6 * * *       # Every 6 hours  
MATCH_REFRESH_CRON=0 */4 * * *   # Every 4 hours
```

## 🧪 Testing Notifications

### API Endpoints

**Send Test Notifications:**
```bash
curl -X POST http://localhost:3000/api/admin/notifications/trigger \
  -H "Content-Type: application/json" \
  -d '{"action": "send_test_notifications", "email": "test@example.com"}'
```

**Trigger Match Refresh:**
```bash
curl -X POST http://localhost:3000/api/admin/notifications/trigger \
  -H "Content-Type: application/json" \
  -d '{"action": "trigger_match_refresh", "projectId": 1}'
```

**Check Queue Status:**
```bash
curl http://localhost:3000/api/admin/notifications/trigger
```

### Manual Testing

1. Create a test project via the API
2. Add some vendors that match the project criteria
3. Rebuild matches to trigger notifications
4. Check email delivery (or console logs in development)

## 🌐 Deployment

### Render.com

1. Connect your GitHub repository
2. Use `render.yaml` configuration (included)
3. Set environment variables in Render dashboard
4. Deploy automatically on push

### Railway

1. Install Railway CLI: `npm install -g @railway/cli`
2. Login: `railway login`
3. Deploy: `railway up`
4. Configure environment variables in Railway dashboard

### AWS ECS/Fargate

1. Build and push Docker image:
```bash
docker build -t your-dockerhub-username/expanders360:latest .
docker push your-dockerhub-username/expanders360:latest
```

2. Use `docker-compose.prod.yml` as reference for ECS task definition
3. Configure RDS (MySQL) and DocumentDB (MongoDB)
4. Use ElastiCache for Redis

### DigitalOcean App Platform

1. Connect GitHub repository
2. Configure build command: `npm run build`
3. Configure run command: `npm start`
4. Add environment variables
5. Configure databases as managed services

## 🔍 Monitoring

### Queue Monitoring

- **Redis Commander**: http://localhost:8081 (development)
- **Queue Stats API**: `GET /api/admin/notifications/trigger`

### Health Checks

- **Application Health**: `GET /api/health`
- **Database Connections**: `GET /api/health/connections`

### Logs

View job execution logs:
```bash
# Docker logs
docker-compose logs -f app

# Local development
npm run dev
```

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js App   │    │   MySQL DB      │    │   MongoDB       │
│   (Frontend +   │◄──►│   (Relational   │    │   (Documents +  │
│    API Routes)  │    │    Data)        │    │   Analytics)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                                              
         ▼                                              
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Redis Queue   │◄──►│  Notification   │◄──►│   Email Service │
│   (Bull Jobs)   │    │    Service      │    │   (SMTP/Mock)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       
         ▼                       ▼                       
┌─────────────────┐    ┌─────────────────┐              
│   Scheduler     │    │   Match Engine  │              
│   Service       │    │   (Algorithm)   │              
│   (Cron Jobs)   │    │                 │              
└─────────────────┘    └─────────────────┘              
```

## 🤝 API Reference

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile

### Projects
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project details
- `POST /api/projects/:id/matches/rebuild` - Rebuild matches

### Vendors
- `GET /api/vendors` - List vendors
- `POST /api/vendors` - Create vendor (admin only)

### Admin
- `GET /api/admin/users` - List users
- `GET /api/admin/config` - System configuration
- `POST /api/admin/notifications/trigger` - Trigger notifications

## 🔒 Security

- JWT-based authentication
- Role-based access control (client/admin)
- Input validation and sanitization
- SQL injection prevention
- CORS configuration
- Environment variable protection

## 🐛 Troubleshooting

### Common Issues

**Email not sending:**
- Check SMTP credentials
- Verify email provider settings
- Check firewall/network restrictions
- Review application logs

**Jobs not running:**
- Ensure Redis is running
- Check `ENABLE_SCHEDULER=true`
- Verify cron expressions
- Check Redis connection

**Database connection issues:**
- Verify database credentials
- Check network connectivity
- Ensure databases are running
- Review connection strings

### Debug Mode

Enable debug logging:
```env
NODE_ENV=development
DEBUG=*
```

## 📝 License

MIT License - see LICENSE file for details.

## 🤖 Support

For issues and questions:
1. Check this README
2. Review application logs
3. Test with provided API endpoints
4. Verify environment configuration
