import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { body } from 'express-validator';

import { config } from './config';
import { authController } from './controllers/auth.controller';

// Create Express app
const app: Application = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Auth middleware for protected routes
const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const userId = req.headers['x-user-id'] as string;
  const userEmail = req.headers['x-user-email'] as string;
  const userRole = req.headers['x-user-role'] as string;
  const userPermissions = req.headers['x-user-permissions'] as string;

  if (userId && userEmail && userRole) {
    (req as any).user = {
      userId,
      email: userEmail,
      role: userRole,
      permissions: userPermissions ? JSON.parse(userPermissions) : [],
    };
  }

  next();
};

// Validation rules
const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'auth-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Auth routes
app.post('/api/auth/register', registerValidation, authController.register.bind(authController));
app.post('/api/auth/login', loginValidation, authController.login.bind(authController));
app.post('/api/auth/refresh', authController.refreshToken.bind(authController));
app.post('/api/auth/logout', authenticate, authController.logout.bind(authController));

// Password routes
app.post('/api/auth/password/forgot', authController.forgotPassword.bind(authController));
app.post('/api/auth/password/reset', authController.resetPassword.bind(authController));
app.post('/api/auth/password/change', authenticate, authController.changePassword.bind(authController));

// MFA routes
app.post('/api/auth/mfa/setup', authenticate, authController.setupMfa.bind(authController));
app.post('/api/auth/mfa/enable', authenticate, authController.enableMfa.bind(authController));
app.post('/api/auth/mfa/disable', authenticate, authController.disableMfa.bind(authController));
app.post('/api/auth/mfa/verify', authController.verifyMfa.bind(authController));

// Profile routes
app.get('/api/auth/me', authenticate, authController.getProfile.bind(authController));
app.put('/api/auth/me', authenticate, authController.updateProfile.bind(authController));

// Email verification
app.get('/api/auth/verify-email/:token', authController.verifyEmail.bind(authController));

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found',
    timestamp: new Date().toISOString(),
  });
});

// Connect to MongoDB and start server
const startServer = async () => {
  try {
    await mongoose.connect(config.mongodb.uri, config.mongodb.options);
    console.log('✅ Connected to MongoDB');

    app.listen(config.server.port, () => {
      console.log(`🚀 Auth Service started on port ${config.server.port}`);
      console.log(`📍 Environment: ${config.server.env}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Closing connections...');
  await mongoose.connection.close();
  process.exit(0);
});

startServer();

export default app;
