import { Injectable } from '@nestjs/common';

@Injectable()
export class ConfigService {
  get<T = string>(key: string, defaultValue?: T): T {
    const value = process.env[key];

    if (value === undefined && defaultValue !== undefined) {
      return defaultValue;
    }

    if (value === undefined) {
      throw new Error(`Configuration key "${key}" is not defined`);
    }

    // Try to parse as JSON for complex types
    if (
      typeof defaultValue === 'object' ||
      typeof defaultValue === 'boolean' ||
      typeof defaultValue === 'number'
    ) {
      try {
        return JSON.parse(value) as T;
      } catch {
        // If parsing fails, return as string if it's not the expected type
        return value as unknown as T;
      }
    }

    return value as unknown as T;
  }

  getOrThrow<T = string>(key: string): T {
    const value = process.env[key];

    if (value === undefined) {
      throw new Error(`Configuration key "${key}" is required but not defined`);
    }

    return value as unknown as T;
  }

  isDevelopment(): boolean {
    return this.get('NODE_ENV', 'development') === 'development';
  }

  isProduction(): boolean {
    return this.get('NODE_ENV') === 'production';
  }

  isTest(): boolean {
    return this.get('NODE_ENV') === 'test';
  }

  getPort(): number {
    return parseInt(this.get('PORT', '3000'), 10);
  }

  getFirebaseConfig() {
    return {
      projectId: this.getOrThrow('FIREBASE_PROJECT_ID'),
      clientEmail: this.get('FIREBASE_CLIENT_EMAIL'),
      privateKey: this.get('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
      databaseURL: this.get('FIREBASE_DATABASE_URL'),
      storageBucket: this.get('FIREBASE_STORAGE_BUCKET'),
      useEmulator: this.isDevelopment(),
    };
  }

  getJwtConfig() {
    return {
      secret: this.getOrThrow('JWT_SECRET'),
      expiresIn: this.get('JWT_EXPIRES_IN', '24h'),
    };
  }

  getCorsConfig() {
    const origins = this.get('CORS_ORIGIN', 'http://localhost:3000,http://localhost:4200');
    return {
      origin: origins.split(',').map(o => o.trim()),
      credentials: true,
    };
  }

  getSentryConfig() {
    return {
      dsn: this.get('SENTRY_DSN'),
      environment: this.get('NODE_ENV', 'development'),
      enabled: this.isProduction(),
    };
  }
}
