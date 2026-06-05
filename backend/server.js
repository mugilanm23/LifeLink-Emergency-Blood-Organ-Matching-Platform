const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const { initializeDatabase } = require('./config/db');
require('dotenv').config();

// Route Imports
const authRoutes = require('./routes/auth');
const donorRoutes = require('./routes/donors');
const requestRoutes = require('./routes/requests');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);

// Configure CORS for HTTP requests
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Socket.IO configuration with permissive CORS
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Map of online users: String(userId) -> socketId
const onlineUsers = new Map();

// Attach io and onlineUsers to Express app for routing access
app.set('io', io);
app.set('onlineUsers', onlineUsers);

// Socket.IO Connection Event Handlers
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Handle client register event mapping userId to socketId
  socket.on('register', (userId) => {
    if (userId) {
      onlineUsers.set(String(userId), socket.id);
      console.log(`User registered: UserID ${userId} maps to SocketID ${socket.id}`);
      console.log(`Total online users: ${onlineUsers.size}`);
    }
  });

  // Handle manual disconnection
  socket.on('disconnect', () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        console.log(`User unregistered: UserID ${userId} disconnected.`);
        break;
      }
    }
    console.log(`Socket disconnected: ${socket.id}. Remaining online users: ${onlineUsers.size}`);
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/admin', adminRoutes);

// Simple Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', online_users: onlineUsers.size });
});

// Start the server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Wait for MySQL to initialize tables
    await initializeDatabase();

    server.listen(PORT, () => {
      console.log(`================================================`);
      console.log(` LifeLink Backend Server is running on port ${PORT}`);
      console.log(`================================================`);
    });
  } catch (error) {
    console.error('Server failed to start due to database connection error:', error.message);
    process.exit(1);
  }
}

startServer();
