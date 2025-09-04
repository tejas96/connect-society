// Simple logger interface for Firebase package
interface LoggerService {
  logAuth(action: string, userId?: string, success?: boolean, metadata?: any): void;
  logError(error: any, metadata?: any): void;
  info(message: string, metadata?: any): void;
}
import { Inject, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FIREBASE_ADMIN_TOKEN } from '../firebase.module';
import { CreateUserOptions, CustomClaims, UpdateUserOptions } from '../interfaces';

@Injectable()
export class AuthService {
  private readonly auth: admin.auth.Auth;

  constructor(
    @Inject(FIREBASE_ADMIN_TOKEN) private readonly firebaseApp: admin.app.App,
    @Inject('LoggerService') private readonly logger: LoggerService
  ) {
    this.auth = firebaseApp.auth();
  }

  // User management
  async createUser(options: CreateUserOptions): Promise<admin.auth.UserRecord> {
    try {
      const userRecord = await this.auth.createUser(options);

      this.logger.logAuth('user_created', userRecord.uid, true, {
        metadata: { email: userRecord.email },
      });

      return userRecord;
    } catch (error) {
      this.logger.logAuth('user_creation_failed', undefined, false, {
        metadata: { email: options.email, error: error.message },
      });
      throw error;
    }
  }

  async getUserById(uid: string): Promise<admin.auth.UserRecord> {
    try {
      const userRecord = await this.auth.getUser(uid);

      this.logger.logAuth('user_fetched', uid, true);

      return userRecord;
    } catch (error) {
      this.logger.logAuth('user_fetch_failed', uid, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async getUserByEmail(email: string): Promise<admin.auth.UserRecord> {
    try {
      const userRecord = await this.auth.getUserByEmail(email);

      this.logger.logAuth('user_fetched_by_email', userRecord.uid, true, {
        metadata: { email },
      });

      return userRecord;
    } catch (error) {
      this.logger.logAuth('user_fetch_by_email_failed', undefined, false, {
        metadata: { email, error: error.message },
      });
      throw error;
    }
  }

  async getUserByPhoneNumber(phoneNumber: string): Promise<admin.auth.UserRecord> {
    try {
      const userRecord = await this.auth.getUserByPhoneNumber(phoneNumber);

      this.logger.logAuth('user_fetched_by_phone', userRecord.uid, true, {
        metadata: { phoneNumber },
      });

      return userRecord;
    } catch (error) {
      this.logger.logAuth('user_fetch_by_phone_failed', undefined, false, {
        metadata: { phoneNumber, error: error.message },
      });
      throw error;
    }
  }

  async updateUser(uid: string, options: UpdateUserOptions): Promise<admin.auth.UserRecord> {
    try {
      const userRecord = await this.auth.updateUser(uid, options);

      this.logger.logAuth('user_updated', uid, true, {
        metadata: { updatedFields: Object.keys(options) },
      });

      return userRecord;
    } catch (error) {
      this.logger.logAuth('user_update_failed', uid, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async deleteUser(uid: string): Promise<void> {
    try {
      await this.auth.deleteUser(uid);

      this.logger.logAuth('user_deleted', uid, true);
    } catch (error) {
      this.logger.logAuth('user_deletion_failed', uid, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async listUsers(
    maxResults: number = 1000,
    pageToken?: string
  ): Promise<{
    users: admin.auth.UserRecord[];
    pageToken?: string;
  }> {
    try {
      const listUsersResult = await this.auth.listUsers(maxResults, pageToken);

      this.logger.info('Users listed', {
        action: 'auth',
        metadata: {
          count: listUsersResult.users.length,
          hasNextPage: !!listUsersResult.pageToken,
        },
      });

      return {
        users: listUsersResult.users,
        pageToken: listUsersResult.pageToken,
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'list_users_failed',
      });
      throw error;
    }
  }

  // Token verification and management
  async verifyIdToken(
    idToken: string,
    checkRevoked: boolean = false
  ): Promise<admin.auth.DecodedIdToken> {
    try {
      const decodedToken = await this.auth.verifyIdToken(idToken, checkRevoked);

      this.logger.logAuth('token_verified', decodedToken.uid, true, {
        metadata: { checkRevoked },
      });

      return decodedToken;
    } catch (error) {
      this.logger.logAuth('token_verification_failed', undefined, false, {
        metadata: { error: error.message, checkRevoked },
      });
      throw error;
    }
  }

  async createCustomToken(uid: string, developerClaims?: CustomClaims): Promise<string> {
    try {
      const customToken = await this.auth.createCustomToken(uid, developerClaims);

      this.logger.logAuth('custom_token_created', uid, true, {
        metadata: { hasClaims: !!developerClaims },
      });

      return customToken;
    } catch (error) {
      this.logger.logAuth('custom_token_creation_failed', uid, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async revokeRefreshTokens(uid: string): Promise<void> {
    try {
      await this.auth.revokeRefreshTokens(uid);

      this.logger.logAuth('refresh_tokens_revoked', uid, true);
    } catch (error) {
      this.logger.logAuth('refresh_token_revocation_failed', uid, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  // Custom claims management
  async setCustomUserClaims(uid: string, customClaims: CustomClaims): Promise<void> {
    try {
      await this.auth.setCustomUserClaims(uid, customClaims);

      this.logger.logAuth('custom_claims_set', uid, true, {
        metadata: { claims: Object.keys(customClaims) },
      });
    } catch (error) {
      this.logger.logAuth('custom_claims_set_failed', uid, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  // Session cookie management
  async createSessionCookie(
    idToken: string,
    sessionCookieOptions: admin.auth.SessionCookieOptions
  ): Promise<string> {
    try {
      const sessionCookie = await this.auth.createSessionCookie(idToken, sessionCookieOptions);

      this.logger.logAuth('session_cookie_created', undefined, true, {
        metadata: { expiresIn: sessionCookieOptions.expiresIn },
      });

      return sessionCookie;
    } catch (error) {
      this.logger.logAuth('session_cookie_creation_failed', undefined, false, {
        metadata: { error: error.message },
      });
      throw error;
    }
  }

  async verifySessionCookie(
    sessionCookie: string,
    checkRevoked: boolean = false
  ): Promise<admin.auth.DecodedIdToken> {
    try {
      const decodedClaims = await this.auth.verifySessionCookie(sessionCookie, checkRevoked);

      this.logger.logAuth('session_cookie_verified', decodedClaims.uid, true, {
        metadata: { checkRevoked },
      });

      return decodedClaims;
    } catch (error) {
      this.logger.logAuth('session_cookie_verification_failed', undefined, false, {
        metadata: { error: error.message, checkRevoked },
      });
      throw error;
    }
  }

  // Password reset and email verification
  async generatePasswordResetLink(
    email: string,
    actionCodeSettings?: admin.auth.ActionCodeSettings
  ): Promise<string> {
    try {
      const link = await this.auth.generatePasswordResetLink(email, actionCodeSettings);

      this.logger.logAuth('password_reset_link_generated', undefined, true, {
        metadata: { email },
      });

      return link;
    } catch (error) {
      this.logger.logAuth('password_reset_link_generation_failed', undefined, false, {
        metadata: { email, error: error.message },
      });
      throw error;
    }
  }

  async generateEmailVerificationLink(
    email: string,
    actionCodeSettings?: admin.auth.ActionCodeSettings
  ): Promise<string> {
    try {
      const link = await this.auth.generateEmailVerificationLink(email, actionCodeSettings);

      this.logger.logAuth('email_verification_link_generated', undefined, true, {
        metadata: { email },
      });

      return link;
    } catch (error) {
      this.logger.logAuth('email_verification_link_generation_failed', undefined, false, {
        metadata: { email, error: error.message },
      });
      throw error;
    }
  }

  // Bulk operations
  async importUsers(
    users: admin.auth.UserImportRecord[],
    options?: admin.auth.UserImportOptions
  ): Promise<admin.auth.UserImportResult> {
    try {
      const result = await this.auth.importUsers(users, options);

      this.logger.info('Users imported', {
        action: 'auth',
        metadata: {
          totalUsers: users.length,
          successCount: result.successCount,
          failureCount: result.failureCount,
        },
      });

      return result;
    } catch (error) {
      this.logger.logError(error, {
        action: 'user_import_failed',
        metadata: { userCount: users.length },
      });
      throw error;
    }
  }

  async deleteUsers(uids: string[]): Promise<admin.auth.DeleteUsersResult> {
    try {
      const result = await this.auth.deleteUsers(uids);

      this.logger.info('Users deleted in bulk', {
        action: 'auth',
        metadata: {
          totalUsers: uids.length,
          successCount: result.successCount,
          failureCount: result.failureCount,
        },
      });

      return result;
    } catch (error) {
      this.logger.logError(error, {
        action: 'bulk_user_deletion_failed',
        metadata: { userCount: uids.length },
      });
      throw error;
    }
  }

  // Utility methods
  async userExists(uid: string): Promise<boolean> {
    try {
      await this.auth.getUser(uid);
      return true;
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        return false;
      }
      throw error;
    }
  }

  async emailExists(email: string): Promise<boolean> {
    try {
      await this.auth.getUserByEmail(email);
      return true;
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        return false;
      }
      throw error;
    }
  }

  // Get the underlying Auth instance
  getAuth(): admin.auth.Auth {
    return this.auth;
  }
}
