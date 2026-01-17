# AuthX - Quick Start Guide

## ⚡ Getting Started in 5 Minutes

### Step 1: Backend Setup (2 minutes)

```bash
cd backend
npm install

# Create .env from template
cp .env.example .env

# Edit .env with your values (see below)
# At minimum, set:
# - MONGODB_URI
# - JWT secrets
# - SMTP credentials (or leave empty for testing)

npm run dev
```

### Step 2: Frontend Setup (2 minutes)

```bash
cd frontend
npm install

# Create .env from template
cp .env.example .env

npm run dev
```

### Step 3: Access Application (1 minute)

Open http://localhost:3000 in your browser

## 🔧 Minimal Configuration

### Backend .env (minimal)
```env
MONGODB_URI=mongodb://localhost:27017/authx
JWT_ACCESS_SECRET=your_secret_key_123
JWT_REFRESH_SECRET=your_refresh_secret_456
JWT_RESET_SECRET=your_reset_secret_789
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### Frontend .env
```env
VITE_API_BASE_URL=http://localhost:5000
VITE_SOCKET_IO_URL=http://localhost:5000
```

## 📝 Testing the App

1. **Create Account**
   - Go to /register
   - Fill in username, email, password
   - Click "Create Account"

2. **Login**
   - Go to /login
   - Enter email and password
   - Click "Sign In"

3. **View Dashboard**
   - See secure dashboard
   - Check connection status
   - Review security features

## 🗄️ Database Setup

### Option 1: Local MongoDB
```bash
# Install MongoDB Community Edition
# https://docs.mongodb.com/manual/installation/

# Start MongoDB service
mongod

# Verify connection
mongo mongodb://localhost:27017
```

### Option 2: MongoDB Atlas (Cloud)
1. Create account: https://www.mongodb.com/cloud/atlas
2. Create a cluster
3. Get connection string
4. Update `MONGODB_URI` in .env

## 📧 Email Setup

### Gmail (Recommended for Testing)
1. Enable 2-Step Verification in Google Account
2. Create App Password: https://myaccount.google.com/apppasswords
3. Use app password as `SMTP_PASS` in .env

### Other Providers
- SendGrid, AWS SES, Mailgun, etc.
- Update SMTP settings in .env

### Skip Email (Testing)
Leave `SMTP_USER` and `SMTP_PASS` empty - emails will be logged to console

## 🔐 Feature Testing

### Test Registration
```
Username: testuser
Email: test@example.com
Password: SecurePass123!
```

### Test Login with MFA
```
Email: test@example.com
Password: SecurePass123!
(MFA code - use authenticator app or test code)
```

### Test Risk Assessment
- Login from different IP addresses
- Login at different times
- Multiple failed login attempts (will lock after 5)

## 🐛 Common Issues

### MongoDB Connection Failed
```
Error: connect ECONNREFUSED
```
**Solution**: Start MongoDB with `mongod`

### Port Already in Use
```
Error: listen EADDRINUSE :::5000
```
**Solution**: Kill process using port or change PORT in .env

### CORS Error
```
Error: Access to XMLHttpRequest blocked by CORS
```
**Solution**: Verify CORS_ORIGIN in backend .env matches frontend URL

### Email Test Fails
```
Error: Invalid credentials
```
**Solution**: Check SMTP_USER and SMTP_PASS in .env

## 📚 Next Steps

1. **Customize Frontend**
   - Edit styles in `frontend/src/styles/`
   - Add more pages and components
   - Customize dashboard

2. **Extend Backend**
   - Add user profile controller
   - Add admin dashboard
   - Create more security features

3. **Deploy**
   - Backend: Heroku, AWS, DigitalOcean
   - Frontend: Vercel, Netlify, GitHub Pages

## 🎯 Project Structure

```
Backend handles:
- User registration & login
- TOTP/OTP generation & verification
- JWT token management
- Email notifications
- Risk assessment
- Session tracking
- Real-time updates via Socket.io

Frontend handles:
- Authentication UI
- MFA verification
- User dashboard
- Real-time status updates
- Protected routes
```

## ✅ Verification Checklist

- [ ] MongoDB is running
- [ ] Backend .env is configured
- [ ] Frontend .env is configured
- [ ] Backend runs on port 5000: `npm run dev`
- [ ] Frontend runs on port 3000: `npm run dev`
- [ ] Can register new account
- [ ] Can login successfully
- [ ] Dashboard loads after login
- [ ] Can logout successfully

## 🆘 Need Help?

1. Check console for errors: Open Developer Tools (F12)
2. Check backend logs: Terminal running `npm run dev`
3. Verify .env configuration
4. Check MongoDB connection
5. Review full README.md for detailed info

---

**You're all set! Start building awesome authentication! 🚀**
