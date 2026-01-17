import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import http from 'http';
import dotenv from 'dotenv';
import { authenticateToken, errorHandler, requestLogger } from './middleware/auth.js';
import authRoutes from './routes/authRoutes.js';

// Load environment variables
dotenv.config();

const app = express();
const server = http.createServer(app);

// Socket.IO configuration
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  path: process.env.SOCKET_IO_PATH || '/socket.io',
});

// ========== MIDDLEWARE ==========

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// CORS
app.use(cors());

// Request logging
app.use(requestLogger);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// ========== API ROUTES ==========

// Authentication routes
app.use('/api/auth', authRoutes);

// ========== SOCKET.IO EVENTS ==========

io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  socket.on('user_login', (data) => {
    console.log('User logged in:', data);
    io.emit('user_activity', {
      type: 'login',
      userName: data.userName,
      timestamp: new Date(),
      riskLevel: data.riskLevel,
    });
  });

  socket.on('risk_assessment', (data) => {
    console.log('Risk assessment:', data);
    io.emit('risk_update', {
      riskScore: data.riskScore,
      riskLevel: data.riskLevel,
      timestamp: new Date(),
    });
  });

  socket.on('activity_log', (data) => {
    console.log('Activity logged:', data);
    io.emit('activity_update', {
      ...data,
      timestamp: new Date(),
    });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// ========== ERROR HANDLING ==========

app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// ========== DATABASE CONNECTION ==========

const connectDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/authx';

    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

// ========== SERVER STARTUP ==========

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const startServer = async () => {
  try {
    await connectDatabase();

    server.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════╗
║         AuthX Backend Server           ║
╚════════════════════════════════════════╝

🚀 Server running on http://localhost:${PORT}
📡 WebSocket: ws://localhost:${PORT}
🌍 Environment: ${NODE_ENV}
🗄️  Database: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/authx'}
✅ Ready to accept connections
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    mongoose.connection.close();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    mongoose.connection.close();
    process.exit(0);
  });
});

// Start server
startServer();

export default app;
