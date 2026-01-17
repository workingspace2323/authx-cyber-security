# AuthX - Production-Grade Authentication Platform

A complete full-stack authentication system with real TOTP OTP, JWT security, risk-based adaptive authentication, email notifications, and real-time updates via Socket.io.

## Project Structure

```
AuthX/
├── backend/
│   ├── src/
│   │   ├── models/
│   │   │   ├── User.js          # User schema with TOTP, backup codes, MFA
│   │   │   ├── Activity.js      # Audit trail
│   │   │   └── Session.js       # Session management
│   │   ├── controllers/
│   │   │   └── authController.js # Auth business logic
│   │   ├── routes/
│   │   │   └── authRoutes.js    # Auth endpoints
│   │   ├── middleware/
│   │   │   └── auth.js          # Auth, MFA, rate limiting
│   │   ├── services/
│   │   │   └── emailService.js  # Email notifications
│   │   ├── utils/
│   │   │   ├── tokenUtils.js    # JWT generation/verification
│   │   │   ├── riskCalculator.js # Risk scoring algorithm
│   │   │   └── otpUtils.js      # TOTP/OTP handling
│   │   └── server.js            # Express + Socket.io setup
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── MFAVerifyPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── MFASetupPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   └── socketService.js
│   │   ├── hooks/
│   │   │   ├── useStore.js
│   │   │   ├── useAuth.js
│   │   │   └── useRealtimeUpdates.js
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── .env.example
└── README.md
```

## Features

### Backend
- **Authentication**: JWT tokens (access + refresh), bcrypt password hashing
- **OTP**: TOTP compatible with Google Authenticator, Microsoft Authenticator, Authy
- **MFA**: Multi-factor authentication with TOTP and backup codes
- **Email**: Real email notifications via Nodemailer
- **Risk Assessment**: Advanced 4-5 factor algorithm analyzing time, attempts, device, behavior, location
- **Rate Limiting**: Configurable request rate limiting
- **Session Management**: Token tracking with MFA verification status
- **Database**: MongoDB with Mongoose ODM
- **Real-time**: Socket.io for live updates

### Frontend
- **React 18**: Modern React with hooks
- **Vite**: Fast bundler and dev server
- **React Router**: Client-side routing
- **Zustand**: Lightweight state management
- **Socket.io Client**: Real-time communication
- **Axios**: HTTP client with interceptors
- **Responsive Design**: Mobile-friendly UI

## Installation & Setup

### Prerequisites
- Node.js 16+
- MongoDB (local or cloud)
- npm or yarn

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and fill in:
   ```
   # Database
   MONGODB_URI=mongodb://localhost:27017/authx
   
   # JWT
   JWT_ACCESS_SECRET=your_access_token_secret_key_here
   JWT_REFRESH_SECRET=your_refresh_token_secret_key_here
   JWT_RESET_SECRET=your_reset_token_secret_key_here
   
   # Email (Gmail SMTP)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   SMTP_FROM=noreply@authx.com
   
   # Server
   PORT=5000
   NODE_ENV=development
   
   # CORS
   CORS_ORIGIN=http://localhost:3000
   
   # Rate Limiting
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=5
   ```

4. **Start MongoDB:**
   ```bash
   # If using local MongoDB
   mongod
   ```

5. **Start the backend server:**
   ```bash
   npm run dev
   ```
   
   Server runs at `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env`:
   ```
   VITE_API_BASE_URL=http://localhost:5000
   VITE_SOCKET_IO_URL=http://localhost:5000
   VITE_APP_NAME=AuthX
   VITE_APP_VERSION=1.0.0
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   
   Frontend runs at `http://localhost:3000`

## API Endpoints

### Authentication

#### Register
```
POST /register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePass123!"
}

Response: 201 Created
{
  "user": { "id", "username", "email", "mfaEnabled" },
  "message": "Registration successful"
}
```

#### Login
```
POST /login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123!"
}

Response: 200 OK
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "user": { "id", "username", "email" },
  "mfaRequired": false
}

OR (if MFA enabled):
{
  "mfaRequired": true,
  "mfaMethod": "totp",
  "sessionId": "temp_session_id"
}
```

#### Setup MFA
```
POST /setup-mfa
Authorization: Bearer {accessToken}

Response: 200 OK
{
  "secret": "base32_encoded_secret",
  "qrCode": "data:image/png;base64,...",
  "backupCodes": ["code1", "code2", ...]
}
```

#### Confirm MFA Setup
```
POST /confirm-mfa
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "totpCode": "123456"
}

Response: 200 OK
{
  "message": "MFA setup confirmed",
  "backupCodes": ["code1", "code2", ...]
}
```

#### Verify MFA Code
```
POST /verify-mfa
Content-Type: application/json

{
  "code": "123456",
  "method": "totp"
}

Response: 200 OK
{
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "user": { "id", "username", "email" }
}
```

#### Logout
```
POST /logout
Authorization: Bearer {accessToken}

Response: 200 OK
{
  "message": "Logged out successfully"
}
```

#### Refresh Token
```
POST /refresh-token
Content-Type: application/json

{
  "refreshToken": "refresh_token"
}

Response: 200 OK
{
  "accessToken": "new_jwt_token"
}
```

## Real-time Events (Socket.io)

### Client Events (Server listens)
- `user_login` - User login event
- `risk_assessment` - Risk assessment update
- `activity_log` - Activity logging

### Server Events (Client listens)
- `socket:connected` - Connection established
- `socket:disconnected` - Connection lost
- `socket:error` - Connection error
- `user_login` - User login broadcasted
- `risk_assessment` - Risk score update
- `activity_log` - Activity logged

## Risk Assessment Algorithm

The system uses a 5-factor risk assessment:

1. **Time Risk** (20% weight): Higher risk during off-hours
2. **Attempt Risk** (30% weight): Tracking failed login attempts
3. **Device Risk** (25% weight): Distinguishing trusted vs new devices
4. **Behavior Risk** (15% weight): Analyzing typing patterns
5. **Location Risk** (10% weight): Detecting impossible travel

Risk Levels:
- 0-30: Low risk
- 30-70: Medium risk
- 70-100: High risk (requires enhanced verification)

## Email Notifications

Automated emails for:
- Login notifications with risk assessment
- MFA setup confirmation
- Suspicious activity alerts
- Device login notifications
- Password reset requests
- Email verification

## Development

### Backend Scripts
```bash
npm start      # Production start
npm run dev    # Development with nodemon
npm test       # Run tests
npm run lint   # Lint code
```

### Frontend Scripts
```bash
npm run dev      # Development server
npm run build    # Production build
npm run preview  # Preview production build
npm run lint     # Lint code
npm run format   # Format code
```

## Security Best Practices

1. **Password Hashing**: bcrypt with 10 salt rounds
2. **Token Security**: JWT with 7-day access, 30-day refresh
3. **Rate Limiting**: 5 requests per 15 minutes per IP
4. **Account Lockout**: 5 failed attempts → 30-minute lockout
5. **TOTP Validation**: 30-second window with drift tolerance
6. **Backup Codes**: 10 single-use recovery codes
7. **CORS**: Restricted to frontend origin
8. **HTTPS**: Enforced in production
9. **Session Tracking**: Active session management with MFA verification
10. **Activity Logging**: Complete audit trail

## Environment Variables

### Backend (.env)
```
MONGODB_URI
JWT_ACCESS_SECRET
JWT_REFRESH_SECRET
JWT_RESET_SECRET
SMTP_HOST
SMTP_PORT
SMTP_USER
SMTP_PASS
SMTP_FROM
PORT
NODE_ENV
CORS_ORIGIN
RATE_LIMIT_WINDOW_MS
RATE_LIMIT_MAX_REQUESTS
```

### Frontend (.env)
```
VITE_API_BASE_URL
VITE_SOCKET_IO_URL
VITE_APP_NAME
VITE_APP_VERSION
```

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `mongod`
- Check `MONGODB_URI` in .env
- Verify database access credentials

### Email Not Sending
- Enable "Less secure app access" in Gmail (or use App Passwords)
- Verify SMTP credentials in .env
- Check email configuration with test endpoint

### CORS Errors
- Ensure `CORS_ORIGIN` matches frontend URL
- Check Socket.io configuration

### TOTP Not Working
- Verify system time is synchronized
- Try different authenticator app
- Use backup codes if available

## Production Deployment

### Backend
1. Set `NODE_ENV=production`
2. Use strong JWT secrets
3. Configure MongoDB Atlas or similar
4. Set up email service (SendGrid, AWS SES, etc.)
5. Enable HTTPS/SSL
6. Configure firewall and security groups
7. Set proper CORS origins
8. Use environment-specific .env files

### Frontend
1. Build for production: `npm run build`
2. Deploy dist/ folder to CDN or web server
3. Configure API endpoints for production
4. Enable gzip compression
5. Set up analytics
6. Configure error tracking

## License

MIT

## Support

For issues or questions, please refer to the documentation or contact the development team.

---

**Created with ❤️ for secure authentication**
