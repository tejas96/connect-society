import { Permission, User, UserRole } from './user.types';

export interface JwtPayload {
  sub: string; // User ID
  email: string;
  iat: number; // Issued at
  exp: number; // Expires at
  roles: UserRole[];
  permissions: Permission[];
  [key: string]: any;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export interface LoginRequest {
  idToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  user: User;
  permissions: string[];
}
