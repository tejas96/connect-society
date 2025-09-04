import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

// Simple logger mock for development
class SimpleLogger {
  logError(error: any, metadata?: any) {
    console.error('Health Service Error:', error?.message || error, metadata);
  }
  warn(message: string, metadata?: any) {
    console.warn('Health Service Warning:', message, metadata);
  }
}

@Injectable()
export class HealthService {
  private readonly logger = new SimpleLogger();

  constructor() {}

  async checkFirebase(): Promise<{ status: string; details?: any }> {
    // For now, just return a mock status since Firebase might not be configured
    return {
      status: 'unknown',
      details: {
        status: 'not_configured',
        note: 'Firebase check disabled for initial setup',
        timestamp: new Date().toISOString(),
      },
    };
  }

  async checkMemory(): Promise<{ status: string; details?: any }> {
    try {
      const memoryUsage = process.memoryUsage();
      const totalMemory = memoryUsage.heapTotal;
      const usedMemory = memoryUsage.heapUsed;
      const usagePercentage = (usedMemory / totalMemory) * 100;

      // Consider unhealthy if memory usage is above 90%
      const isHealthy = usagePercentage < 90;

      const result = {
        used: Math.round((usedMemory / 1024 / 1024) * 100) / 100, // MB
        total: Math.round((totalMemory / 1024 / 1024) * 100) / 100, // MB
        percentage: Math.round(usagePercentage * 100) / 100,
        timestamp: new Date().toISOString(),
      };

      if (!isHealthy) {
        this.logger.warn('High memory usage detected', result as any);
      }

      return {
        status: isHealthy ? 'healthy' : 'unhealthy',
        details: result,
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'health_check_memory',
        metadata: { service: 'memory' },
      });

      return {
        status: 'unhealthy',
        details: {
          error: error.message,
          timestamp: new Date().toISOString(),
        },
      };
    }
  }

  async getHealth() {
    const startTime = Date.now();
    const timestamp = new Date().toISOString();

    try {
      // Check Firebase (but don't fail if it's not available in dev)
      const firebaseCheck = await this.checkFirebase().catch(() => ({
        status: 'unknown',
        details: { status: 'unavailable', note: 'Firebase emulator not running' },
      }));

      // Check memory
      const memoryCheck = await this.checkMemory();

      // Get version info
      const versionInfo = this.getVersionInfo();

      const duration = Date.now() - startTime;

      return {
        status: 'ok',
        timestamp,
        uptime: Math.floor(process.uptime()),
        version: versionInfo.version,
        environment: versionInfo.environment,
        duration: `${duration}ms`,
        services: {
          firebase: firebaseCheck.status,
          memory: memoryCheck.status,
        },
        details: {
          firebase: firebaseCheck.details,
          memory: memoryCheck.details,
          node: {
            version: process.version,
            platform: process.platform,
            arch: process.arch,
          },
        },
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'health_check_failed',
      });

      return {
        status: 'error',
        timestamp,
        uptime: Math.floor(process.uptime()),
        error: error.message,
        duration: `${Date.now() - startTime}ms`,
      };
    }
  }

  async isReady(): Promise<boolean> {
    try {
      // Check if all critical services are available
      const firebaseCheck = await this.checkFirebase();

      // Application is ready if Firebase is accessible or if we're in development mode
      return firebaseCheck.status === 'healthy' || process.env.NODE_ENV === 'development';
    } catch (error) {
      this.logger.logError(error, {
        action: 'health_check_readiness',
      });
      return process.env.NODE_ENV === 'development'; // Always ready in development
    }
  }

  getVersionInfo(): {
    version: string;
    name: string;
    description: string;
    nodeVersion: string;
    environment: string;
  } {
    try {
      // Try to read package.json
      const packagePath = path.join(process.cwd(), 'package.json');
      let packageInfo = {
        name: 'connect-society-backend',
        version: '1.0.0',
        description: 'Connect Society Backend API',
      };

      if (fs.existsSync(packagePath)) {
        const packageContent = fs.readFileSync(packagePath, 'utf8');
        packageInfo = JSON.parse(packageContent);
      }

      return {
        version: packageInfo.version,
        name: packageInfo.name,
        description: packageInfo.description || 'Connect Society Backend API',
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'get_version_info',
      });

      return {
        version: '1.0.0',
        name: 'connect-society-backend',
        description: 'Connect Society Backend API',
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
      };
    }
  }

  // Health metrics for monitoring
  getHealthMetrics() {
    const memoryUsage = process.memoryUsage();

    return {
      uptime: process.uptime(),
      memory: {
        used: memoryUsage.heapUsed,
        total: memoryUsage.heapTotal,
        percentage: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100,
        rss: memoryUsage.rss,
        external: memoryUsage.external,
      },
      cpu: {
        usage: process.cpuUsage(),
      },
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      timestamp: new Date().toISOString(),
    };
  }
}
