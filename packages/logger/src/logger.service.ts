import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';
import 'winston-daily-rotate-file';

interface LogMetadata {
  action?: string;
  userId?: string;
  correlationId?: string;
  duration?: number;
  context?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class LoggerService implements NestLoggerService {
  private readonly logger: winston.Logger;

  constructor() {
    const isDevelopment = process.env.NODE_ENV === 'development';

    // Create console format
    const consoleFormat = winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
        const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
        return `${timestamp} [${level.toUpperCase()}] ${message} ${stack || ''} ${metaStr}`;
      })
    );

    // Create file format
    const fileFormat = winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    );

    const transports: winston.transport[] = [
      // Console transport
      new winston.transports.Console({
        format: isDevelopment ? consoleFormat : fileFormat,
        level: isDevelopment ? 'debug' : 'info',
      }),
    ];

    // Add file transports only in production or when LOG_FILES is enabled
    if (!isDevelopment || process.env.LOG_FILES === 'true') {
      // Error log file
      transports.push(
        new winston.transports.DailyRotateFile({
          filename: 'logs/error-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          level: 'error',
          format: fileFormat,
          maxSize: '20m',
          maxFiles: '14d',
          zippedArchive: true,
        })
      );

      // Combined log file
      transports.push(
        new winston.transports.DailyRotateFile({
          filename: 'logs/combined-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          format: fileFormat,
          maxSize: '20m',
          maxFiles: '14d',
          zippedArchive: true,
        })
      );

      // Access log file
      transports.push(
        new winston.transports.DailyRotateFile({
          filename: 'logs/access-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          format: fileFormat,
          maxSize: '20m',
          maxFiles: '30d',
          zippedArchive: true,
          level: 'info',
        })
      );
    }

    this.logger = winston.createLogger({
      level: isDevelopment ? 'debug' : 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true })
      ),
      transports,
      exceptionHandlers: [
        new winston.transports.Console({
          format: consoleFormat,
        }),
      ],
      rejectionHandlers: [
        new winston.transports.Console({
          format: consoleFormat,
        }),
      ],
    });
  }

  // NestJS LoggerService interface
  log(message: any, context?: string) {
    this.info(message, { context });
  }

  error(message: any, trace?: string, context?: string) {
    this.logger.error(message, { trace, context });
  }

  warn(message: any, context?: string) {
    this.logger.warn(message, { context });
  }

  debug(message: any, context?: string) {
    this.logger.debug(message, { context });
  }

  verbose(message: any, context?: string) {
    this.logger.verbose(message, { context });
  }

  // Enhanced logging methods
  info(message: string, metadata?: LogMetadata) {
    this.logger.info(message, metadata);
  }

  logError(error: Error | any, metadata?: LogMetadata) {
    const errorMessage = error?.message || error?.toString() || 'Unknown error';
    const stack = error?.stack;

    this.logger.error(errorMessage, {
      ...metadata,
      stack,
      errorName: error?.name,
      errorCode: error?.code,
    });
  }

  logAuth(action: string, userId?: string, success?: boolean, metadata?: LogMetadata) {
    this.logger.info(`Auth: ${action}`, {
      ...metadata,
      action: `auth_${action}`,
      userId,
      success,
    });
  }

  logDbOperation(operation: string, collection: string, duration: number, metadata?: LogMetadata) {
    this.logger.info(`DB: ${operation} on ${collection}`, {
      ...metadata,
      action: `db_${operation}`,
      collection,
      duration,
    });
  }

  logApiRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
    metadata?: LogMetadata
  ) {
    const level = statusCode >= 400 ? 'warn' : 'info';

    this.logger.log(level, `API: ${method} ${url} ${statusCode}`, {
      ...metadata,
      action: 'api_request',
      method,
      url,
      statusCode,
      duration,
    });
  }

  logMetric(name: string, value: number, unit?: string, metadata?: LogMetadata) {
    this.logger.info(`Metric: ${name}`, {
      ...metadata,
      action: 'metric',
      metricName: name,
      metricValue: value,
      metricUnit: unit,
    });
  }

  logPerformance(operation: string, duration: number, metadata?: LogMetadata) {
    const level = duration > 1000 ? 'warn' : 'info';

    this.logger.log(level, `Performance: ${operation}`, {
      ...metadata,
      action: 'performance',
      operation,
      duration,
    });
  }

  // Context logging for correlation
  logWithCorrelation(
    level: string,
    message: string,
    correlationId: string,
    metadata?: LogMetadata
  ) {
    this.logger.log(level, message, {
      ...metadata,
      correlationId,
    });
  }

  // Security logging
  logSecurity(
    event: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    metadata?: LogMetadata
  ) {
    this.logger.warn(`Security: ${event}`, {
      ...metadata,
      action: 'security_event',
      event,
      severity,
    });
  }

  // Business logic logging
  logBusiness(event: string, metadata?: LogMetadata) {
    this.logger.info(`Business: ${event}`, {
      ...metadata,
      action: 'business_event',
      event,
    });
  }

  // Get the underlying Winston logger for advanced use cases
  getWinstonLogger(): winston.Logger {
    return this.logger;
  }
}
