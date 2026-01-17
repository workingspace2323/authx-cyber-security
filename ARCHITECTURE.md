# AuthX Architecture & Deployment Guide

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT SIDE                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  React Frontend (Port 3000)                              │  │
│  │  ├── Pages: Login, Register, MFA, Dashboard             │  │
│  │  ├── Services: AuthService, SocketService               │  │
│  │  ├── State: Zustand (auth, UI, security, activity)      │  │
│  │  └── Real-time: Socket.io Client                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           │                                      │
└───────────────────────────┼──────────────────────────────────────┘
                            │
                    HTTP + WebSocket
                            │
┌───────────────────────────┼──────────────────────────────────────┐
│                        SERVER SIDE                              │
├───────────────────────────┼──────────────────────────────────────┤
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Express Server (Port 5000)                              │  │
│  │  ├── Middleware: CORS, Auth, Rate Limit, Logging        │  │
│  │  ├── Routes: /register, /login, /mfa, /logout           │  │
│  │  ├── Controllers: authController (7 functions)          │  │
│  │  └── Socket.io: Real-time events                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│         │                 │                  │                   │
│         ▼                 ▼                  ▼                   │
│   ┌──────────┐      ┌──────────┐       ┌─────────────┐         │
│   │ Database │      │  Email   │       │  Utilities  │         │
│   │          │      │  Service │       │             │         │
│   │ MongoDB  │      │          │       │  • Tokens   │         │
│   │ (Models) │      │ Nodemailer│       │  • OTP/TOTP │         │
│   │          │      │          │       │  • Risk     │         │
│   │ • User   │      │ (Gmail)  │       │  • Crypto   │         │
│   │ • Session│      └──────────┘       └─────────────┘         │
│   │ • Activity                                                   │
│   └──────────┘                                                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Authentication Flow

```
┌──────────────────────────────────────────────────────────────────────┐
│                    AUTHENTICATION FLOW                              │
└──────────────────────────────────────────────────────────────────────┘

1. REGISTRATION
   ┌─────────┐                                          ┌──────────┐
   │ Frontend│─── POST /register ──────────────────────>│ Backend  │
   └─────────┘                                          └──────────┘
                                                             │
                                         ┌────────────────────┐
                                         │ • Hash password    │
                                         │ • Create user doc  │
                                         │ • Send email       │
                                         └────────────────────┘
                                                             │
   ┌─────────┐                                          ┌──────────┐
   │ Frontend│<─── { user, message } ──────────────────│ Backend  │
   └─────────┘                                          └──────────┘

2. LOGIN
   ┌─────────┐                                          ┌──────────┐
   │ Frontend│─── POST /login ─────────────────────────>│ Backend  │
   └─────────┘                                          └──────────┘
                                                             │
                                         ┌────────────────────┐
                                         │ • Verify password  │
                                         │ • Check attempts   │
                                         │ • Calculate risk   │
                                         └────────────────────┘
                                                             │
                    ┌─────────────────────────────────────┤
                    │ MFA Enabled?
                    │
                    ├─── NO ──> Tokens + JWT ─────┐
                    │                             │
                    └─── YES ──> MFA Required ─────┤
                                                     │
   ┌─────────┐                                  ┌──────────┐
   │ Frontend│<───── { tokens, user } ────────<│ Backend  │
   └─────────┘  or  { mfaRequired }            └──────────┘
                                                     ▲
                                                     │
3. MFA VERIFICATION (if required)
   ┌─────────┐                                  ┌──────────┐
   │ Frontend│─── POST /verify-mfa ────────────>│ Backend  │
   └─────────┘   { code, method }               └──────────┘
                                                     │
                                  ┌──────────────────┐
                                  │ • Verify TOTP    │
                                  │ • Check backup   │
                                  │ • Log activity   │
                                  └──────────────────┘
                                                     │
   ┌─────────┐                                  ┌──────────┐
   │ Frontend│<──── { tokens, user } ──────────│ Backend  │
   └─────────┘                                 └──────────┘
                                                     │
                                      ┌──────────────────┐
                                      │ Store tokens in  │
                                      │ localStorage     │
                                      └──────────────────┘

4. AUTHENTICATED REQUESTS
   ┌─────────┐                                  ┌──────────┐
   │ Frontend│─── GET /protected ──────────────>│ Backend  │
   │         │   Headers:                       │          │
   │         │   Auth: Bearer {token}           │          │
   └─────────┘                                  └──────────┘
                                                     │
                                  ┌──────────────────┐
                                  │ • Verify JWT     │
                                  │ • Check session  │
                                  │ • Validate MFA   │
                                  └──────────────────┘
                                                     │
   ┌─────────┐                                  ┌──────────┐
   │ Frontend│<──── { data, status } ──────────│ Backend  │
   └─────────┘                                 └──────────┘

5. TOKEN REFRESH
   ┌─────────┐                                  ┌──────────┐
   │ Frontend│─── POST /refresh-token ────────>│ Backend  │
   │         │   { refreshToken }              │          │
   └─────────┘                                 └──────────┘
                                                     │
                                  ┌──────────────────┐
                                  │ • Verify refresh │
                                  │ • Generate new   │
                                  │   access token   │
                                  └──────────────────┘
                                                     │
   ┌─────────┐                                  ┌──────────┐
   │ Frontend│<──── { accessToken } ──────────│ Backend  │
   └─────────┘                                 └──────────┘
```

## Database Schema

```
┌─────────────────────────────┐
│        USERS COLLECTION      │
├─────────────────────────────┤
│ _id: ObjectId               │
│ username: String (unique)   │
│ email: String (unique)      │
│ password: String (hashed)   │
│ mfaEnabled: Boolean         │
│ totpSecret: String          │
│ backupCodes: [String]       │
│ trustedDevices: [{          │
│   deviceId, name, ipAddr    │
│ }]                          │
│ failedLoginAttempts: Number │
│ accountLocked: Boolean      │
│ lockedUntil: Date           │
│ riskScore: Number           │
│ lastLogin: Date             │
│ createdAt: Date             │
│ updatedAt: Date             │
└─────────────────────────────┘

┌─────────────────────────────┐
│     SESSIONS COLLECTION      │
├─────────────────────────────┤
│ _id: ObjectId               │
│ userId: ObjectId (ref)      │
│ token: String (unique)      │
│ refreshToken: String        │
│ deviceId: String            │
│ deviceName: String          │
│ ipAddress: String           │
│ location: String            │
│ lastActivityAt: Date        │
│ expiresAt: Date             │
│ isActive: Boolean           │
│ twoFactorVerified: Boolean  │
│ mfaMethod: String           │
│ riskScore: Number           │
│ createdAt: Date             │
└─────────────────────────────┘

┌─────────────────────────────┐
│   ACTIVITIES COLLECTION      │
├─────────────────────────────┤
│ _id: ObjectId               │
│ userId: ObjectId (ref)      │
│ activityType: String        │
│ ipAddress: String           │
│ userAgent: String           │
│ deviceDetails: Object       │
│ riskScore: Number           │
│ riskFactors: {              │
│   time, attempts, device    │
│   behavior, location        │
│ }                           │
│ location: String            │
│ status: String              │
│ metadata: Object            │
│ createdAt: Date             │
└─────────────────────────────┘
```

## Risk Assessment Model

```
┌──────────────────────────────────────────────────────────┐
│         RISK ASSESSMENT ALGORITHM (5 FACTORS)            │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  Time Factor (20% weight)                               │
│  ├─ Night hours (20:00-06:00):      60 points           │
│  ├─ Early morning (06:00-09:00):    30 points           │
│  ├─ Business hours (09:00-18:00):   10 points           │
│  └─ Evening (18:00-20:00):          20 points           │
│                                                          │
│  Attempt Factor (30% weight)                            │
│  ├─ 0-1 failed attempts:            10 points           │
│  ├─ 2-3 failed attempts:            30 points           │
│  ├─ 4-5 failed attempts:            60 points           │
│  └─ 5+ failed attempts:             80 points           │
│                                                          │
│  Device Factor (25% weight)                             │
│  ├─ Trusted device:                 10 points           │
│  ├─ Known device (same network):    20 points           │
│  ├─ New device:                     40 points           │
│  └─ Unknown/suspicious:             60 points           │
│                                                          │
│  Behavior Factor (15% weight)                           │
│  ├─ Normal typing pattern:          10 points           │
│  ├─ Slightly unusual:               20 points           │
│  ├─ Unusual typing speed:           40 points           │
│  └─ Extremely suspicious:           60 points           │
│                                                          │
│  Location Factor (10% weight)                           │
│  ├─ Same location:                  5 points            │
│  ├─ Within 100km:                   20 points           │
│  ├─ Within 500km:                   40 points           │
│  ├─ Impossible travel (velocity):   70 points           │
│  └─ Different country:              50 points           │
│                                                          │
│  ┌────────────────────────────────┐                    │
│  │ FINAL RISK SCORE = Weighted    │                    │
│  │ Average of all factors         │                    │
│  └────────────────────────────────┘                    │
│                                                          │
│  Risk Levels:                                           │
│  ├─ 0-30:   LOW    (Normal login allowed)              │
│  ├─ 30-70:  MEDIUM (Requires MFA)                      │
│  └─ 70-100: HIGH   (Enhanced verification required)    │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

## Deployment Options

### Option 1: Heroku (Recommended for beginners)

**Backend Deployment:**
```bash
# Login to Heroku
heroku login

# Create app
heroku create authx-backend

# Add MongoDB Atlas
heroku addons:create mongolab:sandbox

# Set environment variables
heroku config:set JWT_ACCESS_SECRET=xxxxx
heroku config:set JWT_REFRESH_SECRET=xxxxx
heroku config:set SMTP_USER=xxxxx
heroku config:set SMTP_PASS=xxxxx

# Deploy
git push heroku main
```

**Frontend Deployment:**
```bash
# Build
npm run build

# Deploy to Vercel
npm i -g vercel
vercel
```

### Option 2: AWS

**EC2 Instance:**
```bash
# SSH into instance
ssh -i key.pem ec2-user@instance-ip

# Install Node.js
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18

# Clone repo
git clone <repo-url>
cd AuthX/backend
npm install

# Install PM2
npm install -g pm2
pm2 start src/server.js
pm2 save
pm2 startup
```

**RDS for MongoDB:**
- Use MongoDB Atlas (easier than self-hosted)
- Update connection string in environment

**CloudFront for Frontend:**
```bash
npm run build
# Upload dist/ to S3
# Create CloudFront distribution
```

### Option 3: DigitalOcean App Platform

**Create App:**
1. Go to DigitalOcean Dashboard
2. Create App from GitHub repository
3. Configure environment variables
4. Deploy

### Option 4: Docker + Kubernetes

**Dockerfile (Backend):**
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY src ./src

EXPOSE 5000

CMD ["npm", "start"]
```

**Docker Compose:**
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - MONGODB_URI=mongodb://mongo:27017/authx
    depends_on:
      - mongo
      
  mongo:
    image: mongo:6
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db
      
volumes:
  mongo_data:
```

## Environment-Specific Configuration

```
Development (.env.development):
- NODE_ENV=development
- LOG_LEVEL=debug
- RATE_LIMIT_MAX_REQUESTS=100
- CORS_ORIGIN=http://localhost:3000

Staging (.env.staging):
- NODE_ENV=staging
- LOG_LEVEL=info
- RATE_LIMIT_MAX_REQUESTS=20
- CORS_ORIGIN=https://staging.authx.com

Production (.env.production):
- NODE_ENV=production
- LOG_LEVEL=warn
- RATE_LIMIT_MAX_REQUESTS=5
- CORS_ORIGIN=https://authx.com
- SSL_ENABLED=true
- SECURE_COOKIES=true
```

## Monitoring & Logging

### Application Monitoring
- Winston for logging
- Morgan for request logging
- PM2 for process management

### Error Tracking
- Sentry for error monitoring
- LogRocket for frontend monitoring

### Performance Monitoring
- New Relic
- Datadog
- CloudWatch (AWS)

## Scaling Strategies

1. **Horizontal Scaling**
   - Load balancer (Nginx, HAProxy)
   - Multiple server instances
   - Session store (Redis)

2. **Vertical Scaling**
   - Larger server instances
   - Database optimization
   - Caching (Redis)

3. **Database Optimization**
   - Indexing on frequently queried fields
   - Connection pooling
   - Sharding for large datasets

## Security Checklist for Production

- [ ] HTTPS enabled (SSL/TLS certificate)
- [ ] Environment variables secured
- [ ] Database credentials protected
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] Password hashing (bcrypt) enabled
- [ ] JWT secrets are strong and random
- [ ] Email service configured securely
- [ ] Backup strategy in place
- [ ] Monitoring and logging active
- [ ] Firewall rules configured
- [ ] Regular security audits scheduled
- [ ] GDPR/Privacy compliance
- [ ] Error handling doesn't expose sensitive info
- [ ] Database backups automated

---

**Remember: Security is a process, not a destination. Keep monitoring, updating, and improving!**
