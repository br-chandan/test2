import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { authService } from '../services/auth.service';

// Extended request with user info
interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    permissions: string[];
  };
}

/**
 * Auth Controller - Handles authentication endpoints
 */
export class AuthController {
  /**
   * Register new user
   * POST /api/auth/register
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors: errors.array(),
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { email, password, firstName, lastName, role, department } = req.body;

      const user = await authService.register({
        email,
        password,
        firstName,
        lastName,
        role,
        department,
      });

      res.status(201).json({
        status: 'success',
        message: 'User registered successfully. Please verify your email.',
        data: {
          user: {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
          },
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Email already registered') {
        res.status(409).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }

  /**
   * Login user
   * POST /api/auth/login
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors: errors.array(),
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { email, password } = req.body;

      const result = await authService.login(email, password);

      if (result.requiresMfa) {
        res.status(200).json({
          status: 'success',
          message: 'MFA verification required',
          data: {
            requiresMfa: true,
            userId: result.user._id,
          },
          timestamp: new Date().toISOString(),
        });
        return;
      }

      res.status(200).json({
        status: 'success',
        message: 'Login successful',
        data: {
          user: {
            id: result.user._id,
            email: result.user.email,
            firstName: result.user.firstName,
            lastName: result.user.lastName,
            role: result.user.role,
            permissions: result.user.permissions,
          },
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expiresIn: 86400, // 1 day in seconds
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      const errorMessages = [
        'Invalid email or password',
        'Account is temporarily locked',
        'Account is deactivated',
      ];

      if (errorMessages.some(msg => error.message.includes(msg))) {
        res.status(401).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }

  /**
   * Verify MFA token
   * POST /api/auth/mfa/verify
   */
  async verifyMfa(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, token } = req.body;

      const result = await authService.verifyMfa(userId, token);

      res.status(200).json({
        status: 'success',
        message: 'MFA verification successful',
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expiresIn: 86400,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Invalid MFA token') {
        res.status(401).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }

  /**
   * Setup MFA
   * POST /api/auth/mfa/setup
   */
  async setupMfa(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          message: 'Authentication required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const result = await authService.setupMfa(req.user.userId);

      res.status(200).json({
        status: 'success',
        message: 'MFA setup initiated. Scan the QR code with your authenticator app.',
        data: {
          secret: result.secret,
          qrCode: result.qrCode,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Enable MFA
   * POST /api/auth/mfa/enable
   */
  async enableMfa(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          message: 'Authentication required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { token } = req.body;
      await authService.enableMfa(req.user.userId, token);

      res.status(200).json({
        status: 'success',
        message: 'MFA enabled successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Invalid MFA token') {
        res.status(400).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }

  /**
   * Disable MFA
   * POST /api/auth/mfa/disable
   */
  async disableMfa(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          message: 'Authentication required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { password } = req.body;
      await authService.disableMfa(req.user.userId, password);

      res.status(200).json({
        status: 'success',
        message: 'MFA disabled successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Invalid password') {
        res.status(400).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }

  /**
   * Refresh token
   * POST /api/auth/refresh
   */
  async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        res.status(400).json({
          status: 'error',
          message: 'Refresh token is required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const result = await authService.refreshToken(refreshToken);

      res.status(200).json({
        status: 'success',
        message: 'Token refreshed successfully',
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expiresIn: 86400,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid refresh token',
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Logout
   * POST /api/auth/logout
   */
  async logout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          message: 'Authentication required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { refreshToken, logoutAll } = req.body;

      if (logoutAll) {
        await authService.logout(req.user.userId);
      } else {
        await authService.logout(req.user.userId, refreshToken);
      }

      res.status(200).json({
        status: 'success',
        message: logoutAll ? 'Logged out from all devices' : 'Logged out successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Request password reset
   * POST /api/auth/password/forgot
   */
  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body;

      await authService.requestPasswordReset(email);

      res.status(200).json({
        status: 'success',
        message: 'If the email exists, a password reset link will be sent.',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Reset password
   * POST /api/auth/password/reset
   */
  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, password } = req.body;

      await authService.resetPassword(token, password);

      res.status(200).json({
        status: 'success',
        message: 'Password reset successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Invalid or expired reset token') {
        res.status(400).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }

  /**
   * Change password
   * POST /api/auth/password/change
   */
  async changePassword(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          message: 'Authentication required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { currentPassword, newPassword } = req.body;

      await authService.changePassword(req.user.userId, currentPassword, newPassword);

      res.status(200).json({
        status: 'success',
        message: 'Password changed successfully. Please login again.',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Current password is incorrect') {
        res.status(400).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }

  /**
   * Get current user profile
   * GET /api/auth/me
   */
  async getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          message: 'Authentication required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const user = await authService.getUserById(req.user.userId);

      if (!user) {
        res.status(404).json({
          status: 'error',
          message: 'User not found',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      res.status(200).json({
        status: 'success',
        data: { user },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user profile
   * PUT /api/auth/me
   */
  async updateProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          status: 'error',
          message: 'Authentication required',
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { firstName, lastName, department } = req.body;

      const user = await authService.updateProfile(req.user.userId, {
        firstName,
        lastName,
        department,
      });

      res.status(200).json({
        status: 'success',
        message: 'Profile updated successfully',
        data: { user },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Verify email
   * GET /api/auth/verify-email/:token
   */
  async verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token } = req.params;

      await authService.verifyEmail(token);

      res.status(200).json({
        status: 'success',
        message: 'Email verified successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      if (error.message === 'Invalid verification token') {
        res.status(400).json({
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString(),
        });
        return;
      }
      next(error);
    }
  }
}

export const authController = new AuthController();
export default authController;
