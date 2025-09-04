import { DynamicModule, Global, Module, Provider } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseModuleAsyncOptions, FirebaseModuleOptions } from './interfaces';
import { AuthService } from './services/auth.service';
import { FirestoreService } from './services/firestore.service';
import { MessagingService } from './services/messaging.service';
import { StorageService } from './services/storage.service';

export const FIREBASE_ADMIN_TOKEN = 'FIREBASE_ADMIN_TOKEN';
export const FIREBASE_OPTIONS_TOKEN = 'FIREBASE_OPTIONS_TOKEN';

// Simple logger implementation for Firebase package
class SimpleLogger {
  info(message: string, metadata?: any): void {
    console.log(`[INFO] ${message}`, metadata || '');
  }

  warn(message: string, metadata?: any): void {
    console.warn(`[WARN] ${message}`, metadata || '');
  }

  logError(error: any, metadata?: any): void {
    console.error(`[ERROR] ${error?.message || error}`, metadata || '');
  }

  logAuth(action: string, userId?: string, success?: boolean, metadata?: any): void {
    console.log(`[AUTH] ${action} - User: ${userId} - Success: ${success}`, metadata || '');
  }

  logDbOperation(operation: string, collection: string, duration: number, metadata?: any): void {
    console.log(`[DB] ${operation} on ${collection} took ${duration}ms`, metadata || '');
  }
}

@Global()
@Module({})
export class FirebaseModule {
  static forRoot(options: FirebaseModuleOptions): DynamicModule {
    const firebaseProvider: Provider = {
      provide: FIREBASE_ADMIN_TOKEN,
      useFactory: () => {
        return this.createFirebaseApp(options);
      },
    };

    const optionsProvider: Provider = {
      provide: FIREBASE_OPTIONS_TOKEN,
      useValue: options,
    };

    const loggerProvider: Provider = {
      provide: 'LoggerService',
      useClass: SimpleLogger,
    };

    return {
      module: FirebaseModule,
      providers: [
        firebaseProvider,
        optionsProvider,
        loggerProvider,
        FirestoreService,
        AuthService,
        StorageService,
        MessagingService,
      ],
      exports: [
        FIREBASE_ADMIN_TOKEN,
        FIREBASE_OPTIONS_TOKEN,
        FirestoreService,
        AuthService,
        StorageService,
        MessagingService,
      ],
      global: options.global ?? true,
    };
  }

  static forRootAsync(options: FirebaseModuleAsyncOptions): DynamicModule {
    const firebaseProvider: Provider = {
      provide: FIREBASE_ADMIN_TOKEN,
      useFactory: async (...args: any[]) => {
        const config = await options.useFactory(...args);
        return this.createFirebaseApp(config);
      },
      inject: options.inject || [],
    };

    const optionsProvider: Provider = {
      provide: FIREBASE_OPTIONS_TOKEN,
      useFactory: options.useFactory,
      inject: options.inject || [],
    };

    const loggerProvider: Provider = {
      provide: 'LoggerService',
      useClass: SimpleLogger,
    };

    return {
      module: FirebaseModule,
      providers: [
        firebaseProvider,
        optionsProvider,
        loggerProvider,
        FirestoreService,
        AuthService,
        StorageService,
        MessagingService,
      ],
      exports: [
        FIREBASE_ADMIN_TOKEN,
        FIREBASE_OPTIONS_TOKEN,
        FirestoreService,
        AuthService,
        StorageService,
        MessagingService,
      ],
      global: options.global ?? true,
    };
  }

  private static createFirebaseApp(options: FirebaseModuleOptions): admin.app.App {
    const apps = admin.apps;

    // Check if app already exists
    const existingApp = apps.find(app => app?.name === '[DEFAULT]');
    if (existingApp) {
      return existingApp;
    }

    // Create Firebase app configuration
    const firebaseConfig: admin.AppOptions = {
      projectId: options.projectId,
    };

    // Add credentials if not using emulator
    if (!options.useEmulator && options.privateKey && options.clientEmail) {
      firebaseConfig.credential = admin.credential.cert({
        projectId: options.projectId,
        clientEmail: options.clientEmail,
        privateKey: options.privateKey,
      });
    }

    // Add database URL if provided
    if (options.databaseURL) {
      firebaseConfig.databaseURL = options.databaseURL;
    }

    // Add storage bucket if provided
    if (options.storageBucket) {
      firebaseConfig.storageBucket = options.storageBucket;
    }

    // Initialize Firebase app
    const app = admin.initializeApp(firebaseConfig);

    // Configure emulator settings if needed
    if (options.useEmulator) {
      this.configureEmulators(options);
    }

    return app;
  }

  private static configureEmulators(options: FirebaseModuleOptions): void {
    // Set emulator environment variables
    if (options.useEmulator) {
      // Firestore emulator
      if (!process.env.FIRESTORE_EMULATOR_HOST) {
        process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
      }

      // Auth emulator
      if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
        process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';
      }

      // Storage emulator
      if (!process.env.FIREBASE_STORAGE_EMULATOR_HOST) {
        process.env.FIREBASE_STORAGE_EMULATOR_HOST = 'localhost:9199';
      }
    }
  }

  static onApplicationShutdown(): void {
    // Clean up Firebase apps on shutdown
    admin.apps.forEach(app => {
      if (app) {
        app.delete().catch(console.error);
      }
    });
  }
}
