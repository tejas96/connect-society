export enum UserRole {
  ADMIN = 'admin',
  MODERATOR = 'moderator',
  USER = 'user',
  GUEST = 'guest',
}

export enum Permission {
  // User permissions
  USER_READ = 'user:read',
  USER_WRITE = 'user:write',
  USER_DELETE = 'user:delete',

  // Content permissions
  CONTENT_READ = 'content:read',
  CONTENT_WRITE = 'content:write',
  CONTENT_DELETE = 'content:delete',
  CONTENT_MODERATE = 'content:moderate',

  // Admin permissions
  ADMIN_READ = 'admin:read',
  ADMIN_WRITE = 'admin:write',
  SYSTEM_CONFIG = 'system:config',
}

export interface UserCustomClaims {
  role: UserRole;
  permissions?: Permission[];
  [key: string]: any;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    inApp: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'friends' | 'private';
    showEmail: boolean;
    showPhone: boolean;
    allowMessages: boolean;
  };
}

export interface UserProfile {
  firstName?: string;
  lastName?: string;
  bio?: string;
  website?: string;
  location?: string;
  dateOfBirth?: string;
  preferences: UserPreferences;
}

export interface User {
  id: string;
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
  emailVerified: boolean;
  disabled: boolean;
  customClaims?: UserCustomClaims;
  profile?: UserProfile;
  lastSignInAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
