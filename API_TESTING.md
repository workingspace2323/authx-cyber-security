# API Testing Guide

## Using cURL Commands

### 1. Register New User

```bash
curl -X POST http://localhost:5000/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "SecurePass123!"
  }'
```

**Expected Response:**
```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "testuser",
    "email": "test@example.com",
    "mfaEnabled": false
  },
  "message": "Registration successful. Please check your email."
}
```

### 2. Login

```bash
curl -X POST http://localhost:5000/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!"
  }'
```

**Expected Response (No MFA):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "testuser",
    "email": "test@example.com",
    "mfaEnabled": false
  },
  "riskAssessment": {
    "riskScore": 25,
    "riskLevel": "low",
    "factors": {
      "time": 10,
      "attempts": 0,
      "device": 20,
      "behavior": 15,
      "location": 5
    }
  }
}
```

**Expected Response (MFA Required):**
```json
{
  "mfaRequired": true,
  "mfaMethod": "totp",
  "sessionId": "temp_session_123"
}
```

### 3. Setup MFA (Protected)

```bash
# Save the accessToken from login response first
TOKEN="your_access_token_here"

curl -X POST http://localhost:5000/setup-mfa \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "secret": "JBSWY3DPEBLW64TMMQ======",
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADCCAYAAAA...",
  "backupCodes": [
    "1234-5678",
    "2345-6789",
    "3456-7890",
    "4567-8901",
    "5678-9012",
    "6789-0123",
    "7890-1234",
    "8901-2345",
    "9012-3456",
    "0123-4567"
  ],
  "message": "Scan the QR code with your authenticator app. Save backup codes securely."
}
```

### 4. Confirm MFA Setup (Protected)

```bash
# Use TOTP code from your authenticator app
curl -X POST http://localhost:5000/confirm-mfa \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "totpCode": "123456"
  }'
```

**Expected Response:**
```json
{
  "message": "MFA setup confirmed successfully",
  "backupCodes": [
    "1234-5678",
    "2345-6789",
    "..."
  ]
}
```

### 5. Verify MFA Code (During Login)

```bash
curl -X POST http://localhost:5000/verify-mfa \
  -H "Content-Type: application/json" \
  -d '{
    "code": "123456",
    "method": "totp"
  }'
```

**Expected Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "testuser",
    "email": "test@example.com",
    "mfaEnabled": true
  }
}
```

### 6. Verify Using Backup Code

```bash
curl -X POST http://localhost:5000/verify-mfa \
  -H "Content-Type: application/json" \
  -d '{
    "code": "1234-5678",
    "method": "backup"
  }'
```

### 7. Logout (Protected)

```bash
curl -X POST http://localhost:5000/logout \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "message": "Logged out successfully"
}
```

### 8. Refresh Access Token

```bash
curl -X POST http://localhost:5000/refresh-token \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "your_refresh_token_here"
  }'
```

**Expected Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## Using Postman

### 1. Create Environment Variables

**Variable Name:** `base_url`
**Value:** `http://localhost:5000`

**Variable Name:** `accessToken`
**Value:** (Will be set after login)

### 2. Create Requests

**Register:**
- Method: POST
- URL: `{{base_url}}/register`
- Body (JSON):
```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "SecurePass123!"
}
```
- Tests (Set token):
```javascript
if (pm.response.code === 201 || pm.response.code === 200) {
  pm.environment.set("accessToken", pm.response.json().accessToken);
}
```

**Login:**
- Method: POST
- URL: `{{base_url}}/login`
- Body (JSON):
```json
{
  "email": "test@example.com",
  "password": "SecurePass123!"
}
```
- Tests:
```javascript
if (pm.response.code === 200) {
  pm.environment.set("accessToken", pm.response.json().accessToken);
  pm.environment.set("refreshToken", pm.response.json().refreshToken);
}
```

**Setup MFA:**
- Method: POST
- URL: `{{base_url}}/setup-mfa`
- Headers:
  - Key: `Authorization`
  - Value: `Bearer {{accessToken}}`

**Verify MFA Code:**
- Method: POST
- URL: `{{base_url}}/verify-mfa`
- Body (JSON):
```json
{
  "code": "123456",
  "method": "totp"
}
```

**Logout:**
- Method: POST
- URL: `{{base_url}}/logout`
- Headers:
  - Key: `Authorization`
  - Value: `Bearer {{accessToken}}`

## Testing Rate Limiting

```bash
# Test rate limiting (5 requests per 15 minutes by default)
for i in {1..10}; do
  echo "Request $i:"
  curl -X POST http://localhost:5000/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"wrong"}'
  echo "\n"
  sleep 1
done
```

**Expected:** Requests 6-10 should return 429 (Too Many Requests)

## Testing Error Scenarios

### Invalid Email Format
```bash
curl -X POST http://localhost:5000/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "invalid-email",
    "password": "SecurePass123!"
  }'
```

**Expected Response:**
```json
{
  "message": "Invalid email format",
  "error": "validation_error"
}
```

### Weak Password
```bash
curl -X POST http://localhost:5000/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "weak"
  }'
```

**Expected Response:**
```json
{
  "message": "Password must be at least 8 characters",
  "error": "validation_error"
}
```

### Duplicate Email
```bash
# Register with same email twice
curl -X POST http://localhost:5000/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser2",
    "email": "test@example.com",
    "password": "SecurePass123!"
  }'
```

**Expected Response:**
```json
{
  "message": "Email already registered",
  "error": "duplicate_error"
}
```

### Invalid TOTP Code
```bash
curl -X POST http://localhost:5000/verify-mfa \
  -H "Content-Type: application/json" \
  -d '{
    "code": "000000",
    "method": "totp"
  }'
```

**Expected Response:**
```json
{
  "message": "Invalid or expired authentication code",
  "error": "invalid_code"
}
```

### Account Locked (5 failed attempts)
```bash
curl -X POST http://localhost:5000/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "WrongPassword!"
  }'
```

**Expected Response (after 5 attempts):**
```json
{
  "message": "Account locked due to multiple failed login attempts. Try again in 30 minutes.",
  "error": "account_locked",
  "lockedUntil": "2024-01-15T14:30:00Z"
}
```

## Using Frontend for Testing

### Register Flow
1. Navigate to http://localhost:3000/register
2. Enter username, email, password
3. Click "Create Account"
4. Check email for verification link

### Login & MFA Flow
1. Navigate to http://localhost:3000/login
2. Enter email and password
3. Click "Sign In"
4. If MFA required:
   - Scan QR code with authenticator app
   - Enter 6-digit code
   - Click "Verify Code"

### Dashboard
1. After successful login, view dashboard
2. Check real-time connection status
3. See security status and account information

## Performance Testing

### Load Testing with Apache Bench
```bash
# Install Apache Bench (if not installed)
# macOS: brew install httpd
# Ubuntu: sudo apt-get install apache2-utils

# Test register endpoint (100 requests, 10 concurrent)
ab -n 100 -c 10 -p register.json \
  -T application/json \
  http://localhost:5000/register
```

### Load Testing with Artillery
```bash
npm install -g artillery

# Create load-test.yml
cat > load-test.yml << EOF
config:
  target: http://localhost:5000
  phases:
    - duration: 60
      arrivalRate: 10

scenarios:
  - name: "Login Flow"
    flow:
      - post:
          url: /login
          json:
            email: test@example.com
            password: SecurePass123!
EOF

# Run test
artillery run load-test.yml
```

## Checklist for Complete Testing

- [ ] User Registration
- [ ] User Login (without MFA)
- [ ] MFA Setup
- [ ] MFA Verification
- [ ] MFA Using Backup Codes
- [ ] Token Refresh
- [ ] Logout
- [ ] Invalid Credentials
- [ ] Weak Password
- [ ] Duplicate Email
- [ ] Rate Limiting
- [ ] Account Lockout
- [ ] CORS Headers
- [ ] Protected Routes
- [ ] Real-time Socket Events
- [ ] Email Notifications
- [ ] Risk Assessment Calculation
- [ ] Session Management

---

**Happy testing! 🧪**
