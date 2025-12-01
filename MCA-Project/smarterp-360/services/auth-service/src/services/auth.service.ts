import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { User, IUser } from '../models/user.model';
import { config } from '../config';

// Token payload interface
interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  permissions: string[];
}

// Auth service class
export class AuthService {
  /**
   * Register a new user
   */
  async register(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: string;
    department?: string;
  }): Promise<IUser> {
    // Check if user already exists
    const existingUser = await User.findOne({ email: userData.email.toLowerCase() });
    if (existingUser) {
      throw new Error('Email already registered');
    }

    // Set default permissions based on role
    const permissions = this.getDefaultPermissions(userData.role || 'user');

    // Create new user
    const user = new User({
      ...userData,
      email: userData.email.toLowerCase(),
      permissions,
      emailVerificationToken: crypto.randomBytes(32).toString('hex'),
    });

    await user.save();

    // TODO: Send verification email
    // await this.sendVerificationEmail(user);

    return user;
  }

  /**
   * Login user
   */
  async login(email: string, password: string): Promise<{
    user: IUser;
    accessToken: string;
    refreshToken: string;
    requiresMfa: boolean;
  }> {
    // Find user with password
    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password +mfaSecret +refreshTokens');

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check if account is locked
    if (user.isLocked()) {
      throw new Error('Account is temporarily locked. Please try again later.');
    }

    // Check if account is active
    if (!user.isActive) {
      throw new Error('Account is deactivated. Please contact administrator.');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      await user.incrementLoginAttempts();
      throw new Error('Invalid email or password');
    }

    // Reset login attempts on successful login
    if (user.loginAttempts > 0) {
      await user.updateOne({
        $set: { loginAttempts: 0 },
        $unset: { lockUntil: 1 },
      });
    }

    // Check if MFA is enabled
    if (user.mfaEnabled) {
      return {
        user,
        accessToken: '',
        refreshToken: '',
        requiresMfa: true,
      };
    }

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(user);

    // Update last login
    await user.updateOne({ lastLogin: new Date() });

    return {
      user,
      accessToken,
      refreshToken,
      requiresMfa: false,
    };
  }

  /**
   * Verify MFA token
   */
  async verifyMfa(userId: string, token: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const user = await User.findById(userId).select('+mfaSecret +refreshTokens');
    
    if (!user || !user.mfaSecret) {
      throw new Error('MFA not configured');
    }

    const isValid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!isValid) {
      throw new Error('Invalid MFA token');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Update last login
    await user.updateOne({ lastLogin: new Date() });

    return tokens;
  }

  /**
   * Setup MFA for user
   */
  async setupMfa(userId: string): Promise<{
    secret: string;
    qrCode: string;
  }> {
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `SmartERP360:${user.email}`,
      length: 32,
    });

    // Generate QR code
    const qrCode = await QRCode.toDataURL(secret.otpauth_url || '');

    // Save secret temporarily (will be confirmed on first use)
    await user.updateOne({ mfaSecret: secret.base32 });

    return {
      secret: secret.base32,
      qrCode,
    };
  }

  /**
   * Enable MFA after verification
   */
  async enableMfa(userId: string, token: string): Promise<void> {
    const user = await User.findById(userId).select('+mfaSecret');
    
    if (!user || !user.mfaSecret) {
      throw new Error('MFA not configured');
    }

    const isValid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!isValid) {
      throw new Error('Invalid MFA token');
    }

    await user.updateOne({ mfaEnabled: true });
  }

  /**
   * Disable MFA
   */
  async disableMfa(userId: string, password: string): Promise<void> {
    const user = await User.findById(userId).select('+password');
    
    if (!user) {
      throw new Error('User not found');
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new Error('Invalid password');
    }

    await user.updateOne({
      mfaEnabled: false,
      $unset: { mfaSecret: 1 },
    });
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret) as TokenPayload & { type: string };
      
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      // Find user and check if refresh token exists
      const user = await User.findById(decoded.userId).select('+refreshTokens');
      
      if (!user || !user.refreshTokens.includes(refreshToken)) {
        throw new Error('Invalid refresh token');
      }

      // Remove old refresh token
      await user.updateOne({
        $pull: { refreshTokens: refreshToken },
      });

      // Generate new tokens
      return this.generateTokens(user);
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Logout user
   */
  async logout(userId: string, refreshToken?: string): Promise<void> {
    const user = await User.findById(userId).select('+refreshTokens');
    
    if (!user) return;

    if (refreshToken) {
      // Remove specific refresh token
      await user.updateOne({
        $pull: { refreshTokens: refreshToken },
      });
    } else {
      // Remove all refresh tokens (logout from all devices)
      await user.updateOne({
        $set: { refreshTokens: [] },
      });
    }
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<string> {
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      // Don't reveal if email exists
      return 'If the email exists, a reset link will be sent.';
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await user.updateOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    });

    // TODO: Send reset email
    // await this.sendPasswordResetEmail(user, resetToken);

    return resetToken; // In production, don't return this - send via email
  }

  /**
   * Reset password
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+refreshTokens');

    if (!user) {
      throw new Error('Invalid or expired reset token');
    }

    // Update password
    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = []; // Invalidate all sessions

    await user.save();
  }

  /**
   * Change password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await User.findById(userId).select('+password +refreshTokens');
    
    if (!user) {
      throw new Error('User not found');
    }

    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    user.password = newPassword;
    user.refreshTokens = []; // Invalidate all sessions

    await user.save();
  }

  /**
   * Verify email
   */
  async verifyEmail(token: string): Promise<void> {
    const user = await User.findOne({ emailVerificationToken: token });

    if (!user) {
      throw new Error('Invalid verification token');
    }

    await user.updateOne({
      isEmailVerified: true,
      $unset: { emailVerificationToken: 1 },
    });
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<IUser | null> {
    return User.findById(userId);
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: {
    firstName?: string;
    lastName?: string;
    department?: string;
  }): Promise<IUser | null> {
    return User.findByIdAndUpdate(userId, updates, { new: true });
  }

  /**
   * Generate access and refresh tokens
   */
  private async generateTokens(user: IUser): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const payload: TokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      permissions: user.permissions,
    };

    // Generate access token
    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
      issuer: 'smarterp-360',
      audience: 'smarterp-users',
    });

    // Generate refresh token
    const refreshToken = jwt.sign(
      { ...payload, type: 'refresh' },
      config.jwt.refreshSecret,
      {
        expiresIn: config.jwt.refreshExpiresIn,
        issuer: 'smarterp-360',
        audience: 'smarterp-users',
      }
    );

    // Store refresh token
    await User.findByIdAndUpdate(user._id, {
      $push: { refreshTokens: refreshToken },
    });

    return { accessToken, refreshToken };
  }

  /**
   * Get default permissions based on role
   */
  private getDefaultPermissions(role: string): string[] {
    const permissionMap: Record<string, string[]> = {
      admin: ['admin:all'],
      manager: [
        'procurement:read', 'procurement:create', 'procurement:update', 'procurement:approve',
        'inventory:read', 'inventory:create', 'inventory:update', 'inventory:transfer',
        'sales:read', 'sales:create', 'sales:update', 'sales:approve',
        'finance:read', 'finance:create',
        'hr:read', 'hr:approve',
      ],
      user: [
        'procurement:read', 'procurement:create',
        'inventory:read', 'inventory:update',
        'sales:read', 'sales:create',
        'finance:read',
        'hr:read',
      ],
      viewer: [
        'procurement:read',
        'inventory:read',
        'sales:read',
        'finance:read',
        'hr:read',
      ],
    };

    return permissionMap[role] || permissionMap.viewer;
  }
}

export const authService = new AuthService();
export default authService;
