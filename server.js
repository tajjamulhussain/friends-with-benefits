const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";

const server = http.createServer(app);

// Socket.IO configuration with CORS
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket", "polling"],
  allowEIO3: true,
  path: "/socket.io/",
  serveClient: true,
  pingTimeout: 60000,
  pingInterval: 25000
});

// Middleware
app.use(cors({
  origin: "*",
  credentials: true
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Store users in rooms: { roomId: { socketId: { username, socketId, isAdmin } } }
const roomUsers = {};
// Store admin for each room: { roomId: socketId }
const roomAdmins = {};
// Store muted users: { roomId: [socketId1, socketId2, ...] }
const mutedUsers = {};

function getUserList(roomId) {
  if (!roomUsers[roomId]) return [];
  const users = Object.values(roomUsers[roomId]);
  // Add muted status to each user
  initializeMutedUsers(roomId);
  return users.map(user => ({
    ...user,
    isMuted: mutedUsers[roomId]?.includes(user.socketId) || false
  }));
}

function isAdmin(roomId, socketId) {
  return roomAdmins[roomId] === socketId;
}

function emitUserList(roomId) {
  const users = getUserList(roomId);
  io.to(roomId).emit("userListUpdate", users);
}

function initializeMutedUsers(roomId) {
  if (!mutedUsers[roomId]) {
    mutedUsers[roomId] = [];
  }
}

// Health check endpoint (must be before catch-all)
app.get("/health", (req, res) => {
  res.json({ 
    status: "ok", 
    timestamp: new Date().toISOString(),
    rooms: Object.keys(roomUsers).length,
    uptime: process.uptime()
  });
});

io.on("connection", (socket) => {
  console.log("New user connected:", socket.id);

  // Handle reconnection - check if user was already in a room
  socket.on("reconnect", () => {
    console.log("User reconnected:", socket.id);
    // Request user to rejoin room
    socket.emit("requestRejoin");
  });

  socket.on("joinRoom", ({ roomId, username }) => {
    if (!roomId || !username) {
      socket.emit("error", { message: "Room ID and username are required" });
      return;
    }

    const normalizedRoomId = roomId.trim();
    console.log(`User ${username} (${socket.id}) attempting to join room: ${normalizedRoomId}`);
    
    // Leave any previous rooms
    const currentRooms = Array.from(socket.rooms);
    currentRooms.forEach(room => {
      if (room !== socket.id && room !== normalizedRoomId) {
        socket.leave(room);
        // Remove from our tracking if in different room
        if (roomUsers[room] && roomUsers[room][socket.id]) {
          delete roomUsers[room][socket.id];
          emitUserList(room);
        }
      }
    });
    
    // Join the room
    socket.join(normalizedRoomId);
    console.log(`Socket ${socket.id} joined room: ${normalizedRoomId}`);
    
    // Get actual Socket.IO room size
    const room = io.sockets.adapter.rooms.get(normalizedRoomId);
    const roomSize = room ? room.size : 0;
    console.log(`Room ${normalizedRoomId} now has ${roomSize} user(s)`);
    
    // Initialize room if doesn't exist in our tracking
    if (!roomUsers[normalizedRoomId]) {
      roomUsers[normalizedRoomId] = {};
      roomAdmins[normalizedRoomId] = socket.id; // First user becomes admin
      initializeMutedUsers(normalizedRoomId);
      console.log(`Room ${normalizedRoomId} created, ${username} is admin`);
    } else {
      // If user already exists in room (reconnection), don't change admin
      if (roomUsers[normalizedRoomId][socket.id]) {
        console.log(`User ${username} reconnecting to room ${normalizedRoomId}`);
      }
    }
    
    // Check if user is admin
    const isUserAdmin = roomAdmins[normalizedRoomId] === socket.id;
    
    // Add/update user in room
    roomUsers[normalizedRoomId][socket.id] = { 
      socketId: socket.id, 
      username, 
      isAdmin: isUserAdmin 
    };
    
    console.log(`User ${username} (${socket.id}) in room ${normalizedRoomId}${isUserAdmin ? ' as ADMIN' : ''}`);
    console.log(`Total users in room ${normalizedRoomId}: ${Object.keys(roomUsers[normalizedRoomId]).length}`);
    
    // Send updated user list to ALL users in room (using io.to for broadcast)
    const currentUsers = getUserList(normalizedRoomId);
    io.to(normalizedRoomId).emit("userListUpdate", currentUsers);
    console.log(`Sent userListUpdate to room ${normalizedRoomId} with ${currentUsers.length} users`);
    
    // Send admin status to the new user
    socket.emit("adminStatus", { isAdmin: isUserAdmin });
  });

  socket.on("getUserList", ({ roomId }) => {
    if (!roomId) return;
    const normalizedRoomId = roomId.trim();
    const users = getUserList(normalizedRoomId);
    socket.emit("userListUpdate", users);
    console.log(`Sent getUserList response for room ${normalizedRoomId}: ${users.length} users`);
  });

  // Sync room state periodically (helps with Vercel serverless)
  socket.on("syncRoomState", ({ roomId }) => {
    if (!roomId) return;
    const normalizedRoomId = roomId.trim();
    if (roomUsers[normalizedRoomId] && roomUsers[normalizedRoomId][socket.id]) {
      const users = getUserList(normalizedRoomId);
      socket.emit("userListUpdate", users);
      socket.emit("adminStatus", { isAdmin: roomAdmins[normalizedRoomId] === socket.id });
    }
  });

  socket.on("videoAction", ({ roomId, action, time }) => {
    // Only admin can control video
    if (!isAdmin(roomId, socket.id)) {
      socket.emit("error", { message: "Only admin can control video" });
      return;
    }
    socket.to(roomId).emit("videoAction", { action, time });
  });

  socket.on("loadVideo", ({ roomId, videoUrl, isDirectVideo }) => {
    // Only admin can load videos
    if (!isAdmin(roomId, socket.id)) {
      socket.emit("error", { message: "Only admin can load videos" });
      return;
    }
    // Broadcast video URL to all users in room
    io.to(roomId).emit("videoLoaded", { videoUrl, isDirectVideo });
  });

  socket.on("muteUser", ({ roomId, targetSocketId }) => {
    // Only admin can mute users
    if (!isAdmin(roomId, socket.id)) {
      socket.emit("error", { message: "Only admin can mute users" });
      return;
    }
    initializeMutedUsers(roomId);
    if (!mutedUsers[roomId].includes(targetSocketId)) {
      mutedUsers[roomId].push(targetSocketId);
    }
    // Notify the muted user and update user list
    io.to(targetSocketId).emit("userMuted", { muted: true });
    emitUserList(roomId);
  });

  socket.on("unmuteUser", ({ roomId, targetSocketId }) => {
    // Only admin can unmute users
    if (!isAdmin(roomId, socket.id)) {
      socket.emit("error", { message: "Only admin can unmute users" });
      return;
    }
    initializeMutedUsers(roomId);
    mutedUsers[roomId] = mutedUsers[roomId].filter(id => id !== targetSocketId);
    // Notify the unmuted user and update user list
    io.to(targetSocketId).emit("userMuted", { muted: false });
    emitUserList(roomId);
  });

  socket.on("chatMessage", ({ roomId, message, user }) => {
    io.to(roomId).emit("chatMessage", { message, user });
  });

  // WebRTC signaling for voice chat
  socket.on("voiceOffer", ({ roomId, offer, targetId }) => {
    socket.to(targetId).emit("voiceOffer", { offer, fromId: socket.id });
  });

  socket.on("voiceAnswer", ({ roomId, answer, targetId }) => {
    socket.to(targetId).emit("voiceAnswer", { answer, fromId: socket.id });
  });

  socket.on("voiceIceCandidate", ({ roomId, candidate, targetId }) => {
    socket.to(targetId).emit("voiceIceCandidate", { candidate, fromId: socket.id });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    
    // Remove user from all rooms
    for (const roomId in roomUsers) {
      if (roomUsers[roomId][socket.id]) {
        // If admin left, assign new admin (first remaining user)
        if (roomAdmins[roomId] === socket.id) {
          const remainingUsers = Object.keys(roomUsers[roomId]).filter(id => id !== socket.id);
          if (remainingUsers.length > 0) {
            roomAdmins[roomId] = remainingUsers[0];
            // Update admin status for new admin
            if (roomUsers[roomId][remainingUsers[0]]) {
              roomUsers[roomId][remainingUsers[0]].isAdmin = true;
              io.to(remainingUsers[0]).emit("adminStatus", { isAdmin: true });
            }
            console.log(`Admin transferred in room ${roomId}`);
          } else {
            // Room is empty, clean up
            delete roomUsers[roomId];
            delete roomAdmins[roomId];
            delete mutedUsers[roomId];
          }
        }
        
        delete roomUsers[roomId][socket.id];
        
        // Remove from muted list
        if (mutedUsers[roomId]) {
          mutedUsers[roomId] = mutedUsers[roomId].filter(id => id !== socket.id);
        }
        
        emitUserList(roomId);
      }
    }
  });
});

// Serve index.html for all routes (SPA support) - MUST be last
app.get("*", (req, res, next) => {
  // Skip if it's a socket.io request or static file
  if (req.path.startsWith("/socket.io/")) {
    return next();
  }
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Error handling
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

// Export for Vercel serverless functions
// Vercel will use this as a serverless function
module.exports = app;

// Also attach the server and io for potential use
module.exports.server = server;
module.exports.io = io;

// Start server for local development (when not on Vercel)
if (!process.env.VERCEL && require.main === module) {
  server.listen(PORT, () => {
    console.log(`🚀 WatchTogether server running on port ${PORT}`);
    console.log(`📡 Environment: ${NODE_ENV}`);
    console.log(`🌐 Server ready at http://localhost:${PORT}`);
    
    if (NODE_ENV === "production") {
      console.log(`✅ Production mode - Server ready to accept connections`);
    }
  });
}
