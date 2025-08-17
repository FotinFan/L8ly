import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { Server as SocketIOServer } from "socket.io";
import { storage } from "./storage";
import { insertUserSchema, loginSchema, updateProfileSchema } from "@shared/schema";
import type { Message } from "@shared/schema";
import fs from "fs/promises";
import path from "path";
import multer from "multer";
import { nanoid } from "nanoid";

// Extend Request type to include session
declare module 'express-session' {
  interface SessionData {
    userId?: number;
  }
}

interface AuthenticatedRequest extends Request {
  session: {
    userId?: number;
    destroy: (callback: (err?: any) => void) => void;
  };
}

// Path to messages JSON file
const messagesFilePath = path.join(process.cwd(), 'messages.json');

// Initialize messages file
async function initializeMessagesFile() {
  try {
    await fs.access(messagesFilePath);
  } catch {
    // File doesn't exist, create it
    await fs.writeFile(messagesFilePath, JSON.stringify([], null, 2));
  }
}

// Read messages from file
async function readMessagesFromFile(): Promise<Message[]> {
  try {
    const data = await fs.readFile(messagesFilePath, 'utf8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

// Write messages to file
async function writeMessagesToFile(messages: Message[]) {
  await fs.writeFile(messagesFilePath, JSON.stringify(messages, null, 2));
}

// Configure multer for avatar uploads
const storage_multer = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'public', 'avatars');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create upload directory:', error);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const fileExtension = path.extname(file.originalname);
    const fileName = `${nanoid()}_${Date.now()}${fileExtension}`;
    cb(null, fileName);
  }
});

const upload = multer({
  storage: storage_multer,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize messages file and seed default users on startup
  await initializeMessagesFile();
  await storage.seedDefaultUsers();

  const httpServer = createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // WebSocket connection handling
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  // Auth routes
  app.post("/api/auth/login", async (req: AuthenticatedRequest, res) => {
    try {
      const { emailOrUsername, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmailOrUsername(emailOrUsername);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Store user in session
      req.session.userId = user.id;
      
      res.json({ 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.post("/api/auth/register", async (req: AuthenticatedRequest, res) => {
    try {
      const userData = insertUserSchema.parse({
        ...req.body,
        role: "user" // Default role for new users
      });

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const existingUsername = await storage.getUserByUsername(userData.username);
      if (existingUsername) {
        return res.status(400).json({ message: "Username already taken" });
      }

      const user = await storage.createUser(userData);
      
      // Store user in session
      req.session.userId = user.id;
      
      res.json({ 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      console.error("Register error:", error);
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.post("/api/auth/logout", (req: AuthenticatedRequest, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Could not log out" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", async (req: AuthenticatedRequest, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      accentColor: user.accentColor
    });
  });

  app.patch("/api/auth/profile", async (req: AuthenticatedRequest, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    try {
      const profileData = updateProfileSchema.parse(req.body);
      const updatedUser = await storage.updateUserProfile(req.session.userId, profileData);
      
      res.json({
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        role: updatedUser.role,
        avatarUrl: updatedUser.avatarUrl,
        accentColor: updatedUser.accentColor
      });
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(400).json({ message: "Invalid profile data" });
    }
  });

  // Avatar upload route
  app.post("/api/auth/avatar", upload.single('avatar'), async (req: AuthenticatedRequest, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    try {
      const avatarUrl = `/avatars/${req.file.filename}`;
      const updatedUser = await storage.updateUserProfile(req.session.userId, { avatarUrl });
      
      res.json({
        avatarUrl: updatedUser.avatarUrl,
        message: "Avatar updated successfully"
      });
    } catch (error) {
      console.error("Avatar upload error:", error);
      res.status(500).json({ message: "Failed to update avatar" });
    }
  });

  // Message routes
  app.get("/api/messages", async (req: AuthenticatedRequest, res) => {
    const messages = await readMessagesFromFile();
    res.json(messages);
  });

  app.post("/api/messages", async (req: AuthenticatedRequest, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const { text } = req.body;
    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ message: "Message text is required" });
    }

    const message: Message = {
      id: Date.now().toString(),
      username: user.username,
      text: text.trim(),
      timestamp: new Date().toISOString(),
      isAdmin: user.role === "admin",
      avatarUrl: user.avatarUrl,
      accentColor: user.accentColor || "#26bf40"
    };

    // Read current messages, add new message, and save
    const messages = await readMessagesFromFile();
    messages.push(message);
    
    // Keep only last 1000 messages to prevent file from growing too large
    if (messages.length > 1000) {
      messages.splice(0, messages.length - 1000);
    }
    
    await writeMessagesToFile(messages);
    
    // Broadcast the new message to all connected clients
    io.emit('newMessage', message);
    
    res.json(message);
  });

  // Admin routes
  app.get("/api/admin/users", async (req: AuthenticatedRequest, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const allUsers = await storage.getAllUsers();
    res.json(allUsers);
  });

  return httpServer;
}
