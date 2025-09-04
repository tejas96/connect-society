import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as admin from 'firebase-admin';

import { AuthService as FirebaseAuthService, FirestoreService } from '@connect-society/firebase';
import { LoggerService } from '@connect-society/logger';
import { AuthResponse, JwtPayload, Permission, User, UserRole } from '@connect-society/types';

import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly firebaseAuth: FirebaseAuthService,
    private readonly firestore: FirestoreService,
    private readonly logger: LoggerService
  ) {}

  async validateFirebaseToken(idToken: string): Promise<admin.auth.DecodedIdToken> {
    try {
      const decodedToken = await this.firebaseAuth.verifyIdToken(idToken, true);
      this.logger.logAuth('firebase_token_validated', decodedToken.uid, true);
      return decodedToken;
    } catch (error) {
      this.logger.logAuth('firebase_token_validation_failed', undefined, false, {
        metadata: { error: error.message },
      });
      throw new UnauthorizedException('Invalid Firebase token');
    }
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    try {
      // Validate Firebase ID token
      const decodedToken = await this.validateFirebaseToken(loginDto.idToken);
      
      // Get or create user in Firestore
      let user = await this.getUserFromFirestore(decodedToken.uid);
      
      if (!user) {
        user = await this.createUserFromFirebaseToken(decodedToken);
      } else {
        // Update last sign in
        await this.updateUserLastSignIn(user.id);
      }

      // Generate JWT tokens
      const tokens = await this.generateTokens(user);

      this.logger.logAuth('login_successful', user.id, true, {
        metadata: { email: user.email, method: 'firebase' },
      });

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: tokens.expiresIn,
        user,
      };
    } catch (error) {
      this.logger.logAuth('login_failed', undefined, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async refreshToken(refreshTokenDto: RefreshTokenDto): Promise<AuthResponse> {
    try {
      // Verify refresh token
      const payload = this.jwtService.verify(refreshTokenDto.refreshToken, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      // Get user from database
      const user = await this.getUserFromFirestore(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Generate new tokens
      const tokens = await this.generateTokens(user);

      this.logger.logAuth('token_refreshed', user.id, true);

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: tokens.expiresIn,
        user,
      };
    } catch (error) {
      this.logger.logAuth('token_refresh_failed', undefined, false, {
        metadata: { error: error.message },
      });
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string): Promise<void> {
    try {
      // Revoke Firebase refresh tokens
      await this.firebaseAuth.revokeRefreshTokens(userId);
      
      this.logger.logAuth('logout_successful', userId, true);
    } catch (error) {
      this.logger.logAuth('logout_failed', userId, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async getUserProfile(userId: string): Promise<User> {
    try {
      const user = await this.getUserFromFirestore(userId);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      this.logger.logAuth('profile_retrieved', userId, true);
      return user;
    } catch (error) {
      this.logger.logAuth('profile_retrieval_failed', userId, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async updateUserProfile(userId: string, updates: Partial<User>): Promise<User> {
    try {
      // Update user in Firestore
      await this.firestore.updateDocument('users', userId, {
        ...updates,
        updatedAt: new Date(),
      });

      // Get updated user
      const user = await this.getUserFromFirestore(userId);
      
      this.logger.logAuth('profile_updated', userId, true, {
        metadata: { updatedFields: Object.keys(updates) },
      });

      return user;
    } catch (error) {
      this.logger.logAuth('profile_update_failed', userId, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async deleteUserAccount(userId: string): Promise<void> {
    try {
      // Delete from Firebase Auth
      await this.firebaseAuth.deleteUser(userId);
      
      // Delete from Firestore
      await this.firestore.deleteDocument('users', userId);

      this.logger.logAuth('account_deleted', userId, true);
    } catch (error) {
      this.logger.logAuth('account_deletion_failed', userId, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  // Role and permission management
  async assignRole(userId: string, role: UserRole): Promise<void> {
    try {
      // Update custom claims in Firebase
      await this.firebaseAuth.setCustomUserClaims(userId, { role });
      
      // Update user in Firestore
      await this.firestore.updateDocument('users', userId, {
        customClaims: { role },
        updatedAt: new Date(),
      });

      this.logger.logAuth('role_assigned', userId, true, {
        metadata: { role },
      });
    } catch (error) {
      this.logger.logAuth('role_assignment_failed', userId, false, {
        metadata: { role, error: error.message },
      });
      throw error;
    }
  }

  async getUserPermissions(userId: string): Promise<Permission[]> {
    try {
      const user = await this.getUserFromFirestore(userId);
      if (!user || !user.customClaims?.role) {
        return [];
      }

      return this.getRolePermissions(user.customClaims.role);
    } catch (error) {
      this.logger.logError(error, {
        action: 'get_user_permissions_failed',
        metadata: { userId },
      });
      return [];
    }
  }

  private getRolePermissions(role: UserRole): Permission[] {
    const rolePermissions = {
      [UserRole.ADMIN]: [
        Permission.USER_READ,
        Permission.USER_WRITE,
        Permission.USER_DELETE,
        Permission.CONTENT_READ,
        Permission.CONTENT_WRITE,
        Permission.CONTENT_DELETE,
        Permission.CONTENT_MODERATE,
        Permission.ADMIN_READ,
        Permission.ADMIN_WRITE,
        Permission.SYSTEM_CONFIG,
      ],
      [UserRole.MODERATOR]: [
        Permission.USER_READ,
        Permission.CONTENT_READ,
        Permission.CONTENT_WRITE,
        Permission.CONTENT_MODERATE,
      ],
      [UserRole.USER]: [
        Permission.USER_READ,
        Permission.CONTENT_READ,
        Permission.CONTENT_WRITE,
      ],
      [UserRole.GUEST]: [
        Permission.CONTENT_READ,
      ],
    };

    return rolePermissions[role] || [];
  }

  // Private helper methods
  private async getUserFromFirestore(uid: string): Promise<User | null> {
    try {
      const userDoc = await this.firestore.getDocument<User>('users', uid);
      return userDoc;
    } catch (error) {
      this.logger.logError(error, {
        action: 'get_user_from_firestore_failed',
        metadata: { uid },
      });
      return null;
    }
  }

  private async createUserFromFirebaseToken(decodedToken: admin.auth.DecodedIdToken): Promise<User> {
    try {
      // Get additional user info from Firebase
      const firebaseUser = await this.firebaseAuth.getUserById(decodedToken.uid);
      
      const newUser: Partial<User> = {
        uid: decodedToken.uid,
        email: decodedToken.email,
        displayName: firebaseUser.displayName || null,
        photoURL: firebaseUser.photoURL || null,
        phoneNumber: firebaseUser.phoneNumber || null,
        emailVerified: decodedToken.email_verified || false,
        disabled: firebaseUser.disabled,
        customClaims: decodedToken.role ? { role: decodedToken.role } : { role: UserRole.USER },
        lastSignInAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        profile: {
          preferences: {
            theme: 'auto',
            language: 'en',
            notifications: {
              email: true,
              push: true,
              sms: false,
              inApp: true,
            },
            privacy: {
              profileVisibility: 'public',
              showEmail: false,
              showPhone: false,
              allowMessages: true,
            },
          },
        },
      };

      // Save to Firestore
      await this.firestore.createDocument('users', decodedToken.uid, newUser);
      
      const user = await this.getUserFromFirestore(decodedToken.uid);
      
      this.logger.logAuth('user_created_from_firebase', decodedToken.uid, true, {
        metadata: { email: decodedToken.email },
      });

      return user;
    } catch (error) {
      this.logger.logAuth('user_creation_from_firebase_failed', decodedToken.uid, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  private async updateUserLastSignIn(userId: string): Promise<void> {
    try {
      await this.firestore.updateDocument('users', userId, {
        lastSignInAt: new Date(),
        updatedAt: new Date(),
      });
    } catch (error) {
      this.logger.logError(error, {
        action: 'update_last_sign_in_failed',
        metadata: { userId },
      });
      // Don't throw - this is not critical
    }
  }

  private async generateTokens(user: User): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 hours
      roles: user.customClaims?.role ? [user.customClaims.role] : [UserRole.USER],
      permissions: await this.getUserPermissions(user.id),
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '7d' }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 24 * 60 * 60, // 24 hours in seconds
    };
  }
}
