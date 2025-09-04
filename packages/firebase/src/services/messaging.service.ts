// Simple logger interface for Firebase package
interface LoggerService {
  info(message: string, metadata?: any): void;
  warn(message: string, metadata?: any): void;
  logError(error: any, metadata?: any): void;
}
import { Inject, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FIREBASE_ADMIN_TOKEN } from '../firebase.module';
import { BatchResponse, SendMessageOptions } from '../interfaces';

@Injectable()
export class MessagingService {
  private readonly messaging: admin.messaging.Messaging;

  constructor(
    @Inject(FIREBASE_ADMIN_TOKEN) private readonly firebaseApp: admin.app.App,
    @Inject('LoggerService') private readonly logger: LoggerService
  ) {
    this.messaging = firebaseApp.messaging();
  }

  // Single message operations
  async sendMessage(options: SendMessageOptions): Promise<string> {
    const startTime = Date.now();

    try {
      let message: admin.messaging.Message;

      // Create message based on target type
      if (options.token) {
        message = {
          token: options.token,
          notification: options.notification,
          data: options.data,
          android: options.android,
          apns: options.apns,
          webpush: options.webpush,
        };
      } else if (options.topic) {
        message = {
          topic: options.topic,
          notification: options.notification,
          data: options.data,
          android: options.android,
          apns: options.apns,
          webpush: options.webpush,
        };
      } else if (options.condition) {
        message = {
          condition: options.condition,
          notification: options.notification,
          data: options.data,
          android: options.android,
          apns: options.apns,
          webpush: options.webpush,
        };
      } else {
        throw new Error('Message must have a token, topic, or condition');
      }

      const messageId = await this.messaging.send(message);

      const duration = Date.now() - startTime;
      this.logger.info('Message sent', {
        action: 'messaging_send',
        duration,
        metadata: {
          messageId,
          target: options.token ? 'token' : options.topic ? 'topic' : 'condition',
          hasNotification: !!options.notification,
          hasData: !!options.data,
        },
      });

      return messageId;
    } catch (error) {
      this.logger.logError(error, {
        action: 'messaging_send_failed',
        metadata: {
          target: options.token ? 'token' : options.topic ? 'topic' : 'condition',
        },
      });
      throw error;
    }
  }

  async sendToToken(
    token: string,
    notification: { title: string; body: string; imageUrl?: string },
    data?: { [key: string]: string }
  ): Promise<string> {
    return this.sendMessage({
      token,
      notification,
      data,
    });
  }

  async sendToTopic(
    topic: string,
    notification: { title: string; body: string; imageUrl?: string },
    data?: { [key: string]: string }
  ): Promise<string> {
    return this.sendMessage({
      topic,
      notification,
      data,
    });
  }

  async sendToCondition(
    condition: string,
    notification: { title: string; body: string; imageUrl?: string },
    data?: { [key: string]: string }
  ): Promise<string> {
    return this.sendMessage({
      condition,
      notification,
      data,
    });
  }

  // Batch operations
  async sendMulticast(
    tokens: string[],
    notification: { title: string; body: string; imageUrl?: string },
    data?: { [key: string]: string },
    android?: admin.messaging.AndroidConfig,
    apns?: admin.messaging.ApnsConfig,
    webpush?: admin.messaging.WebpushConfig
  ): Promise<BatchResponse> {
    const startTime = Date.now();

    try {
      const message: admin.messaging.MulticastMessage = {
        tokens,
        notification,
        data,
        android,
        apns,
        webpush,
      };

      const response = await this.messaging.sendMulticast(message);

      const duration = Date.now() - startTime;
      this.logger.info('Multicast message sent', {
        action: 'messaging_multicast',
        duration,
        metadata: {
          totalTokens: tokens.length,
          successCount: response.successCount,
          failureCount: response.failureCount,
        },
      });

      return {
        responses: response.responses.map((resp, index) => ({
          success: resp.success,
          messageId: resp.messageId,
          error: resp.error ? new Error(resp.error.message) : undefined,
        })),
        successCount: response.successCount,
        failureCount: response.failureCount,
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'messaging_multicast_failed',
        metadata: { tokenCount: tokens.length },
      });
      throw error;
    }
  }

  async sendAll(messages: admin.messaging.Message[]): Promise<BatchResponse> {
    const startTime = Date.now();

    try {
      const response = await this.messaging.sendAll(messages);

      const duration = Date.now() - startTime;
      this.logger.info('Batch messages sent', {
        action: 'messaging_send_all',
        duration,
        metadata: {
          totalMessages: messages.length,
          successCount: response.successCount,
          failureCount: response.failureCount,
        },
      });

      return {
        responses: response.responses.map(resp => ({
          success: resp.success,
          messageId: resp.messageId,
          error: resp.error ? new Error(resp.error.message) : undefined,
        })),
        successCount: response.successCount,
        failureCount: response.failureCount,
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'messaging_send_all_failed',
        metadata: { messageCount: messages.length },
      });
      throw error;
    }
  }

  // Topic management
  async subscribeToTopic(tokens: string[], topic: string): Promise<void> {
    const startTime = Date.now();

    try {
      const response = await this.messaging.subscribeToTopic(tokens, topic);

      const duration = Date.now() - startTime;
      this.logger.info('Tokens subscribed to topic', {
        action: 'messaging_subscribe_topic',
        duration,
        metadata: {
          topic,
          tokenCount: tokens.length,
          successCount: response.successCount,
          failureCount: response.failureCount,
        },
      });

      if (response.failureCount > 0) {
        this.logger.warn('Some tokens failed to subscribe', {
          action: 'messaging_subscribe_topic_partial_failure',
          metadata: {
            topic,
            failureCount: response.failureCount,
            errors: response.errors?.map(err => err.error.message),
          },
        } as any);
      }
    } catch (error) {
      this.logger.logError(error, {
        action: 'messaging_subscribe_topic_failed',
        metadata: { topic, tokenCount: tokens.length },
      });
      throw error;
    }
  }

  async unsubscribeFromTopic(tokens: string[], topic: string): Promise<void> {
    const startTime = Date.now();

    try {
      const response = await this.messaging.unsubscribeFromTopic(tokens, topic);

      const duration = Date.now() - startTime;
      this.logger.info('Tokens unsubscribed from topic', {
        action: 'messaging_unsubscribe_topic',
        duration,
        metadata: {
          topic,
          tokenCount: tokens.length,
          successCount: response.successCount,
          failureCount: response.failureCount,
        },
      });

      if (response.failureCount > 0) {
        this.logger.warn('Some tokens failed to unsubscribe', {
          action: 'messaging_unsubscribe_topic_partial_failure',
          metadata: {
            topic,
            failureCount: response.failureCount,
            errors: response.errors?.map(err => err.error.message),
          },
        } as any);
      }
    } catch (error) {
      this.logger.logError(error, {
        action: 'messaging_unsubscribe_topic_failed',
        metadata: { topic, tokenCount: tokens.length },
      });
      throw error;
    }
  }

  // Advanced messaging features
  async sendWithRetry(
    options: SendMessageOptions,
    maxRetries: number = 3,
    retryDelayMs: number = 1000
  ): Promise<string> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.sendMessage(options);
      } catch (error) {
        lastError = error;

        this.logger.warn(`Message send attempt ${attempt} failed`, {
          action: 'messaging_send_retry',
          metadata: {
            attempt,
            maxRetries,
            error: error.message,
          },
        } as any);

        if (attempt < maxRetries) {
          await this.delay(retryDelayMs * attempt);
        }
      }
    }

    throw lastError;
  }

  async scheduleMessage(options: SendMessageOptions, delayMs: number): Promise<NodeJS.Timeout> {
    this.logger.info('Message scheduled', {
      action: 'messaging_schedule',
      metadata: {
        delayMs,
        target: options.token ? 'token' : options.topic ? 'topic' : 'condition',
      },
    });

    return setTimeout(async () => {
      try {
        await this.sendMessage(options);
      } catch (error) {
        this.logger.logError(error, {
          action: 'messaging_scheduled_send_failed',
        });
      }
    }, delayMs);
  }

  // Template-based messaging
  async sendNotificationTemplate(
    template: {
      title: string;
      body: string;
      imageUrl?: string;
      actionUrl?: string;
    },
    targets: {
      tokens?: string[];
      topic?: string;
      condition?: string;
    },
    data?: { [key: string]: string }
  ): Promise<string | BatchResponse> {
    const notification = {
      title: template.title,
      body: template.body,
      imageUrl: template.imageUrl,
    };

    const messageData = {
      ...data,
      ...(template.actionUrl && { actionUrl: template.actionUrl }),
    };

    if (targets.tokens && targets.tokens.length > 0) {
      if (targets.tokens.length === 1) {
        return this.sendToToken(targets.tokens[0], notification, messageData);
      } else {
        return this.sendMulticast(targets.tokens, notification, messageData);
      }
    } else if (targets.topic) {
      return this.sendToTopic(targets.topic, notification, messageData);
    } else if (targets.condition) {
      return this.sendToCondition(targets.condition, notification, messageData);
    } else {
      throw new Error('No valid targets specified');
    }
  }

  // Analytics and monitoring
  async validateTokens(tokens: string[]): Promise<{
    validTokens: string[];
    invalidTokens: string[];
  }> {
    const validTokens: string[] = [];
    const invalidTokens: string[] = [];

    // Send a dry-run message to validate tokens
    try {
      const message: admin.messaging.MulticastMessage = {
        tokens,
        notification: {
          title: 'Test',
          body: 'Test',
        },
      };

      const response = await this.messaging.sendMulticast(message);

      response.responses.forEach((resp, index) => {
        if (resp.success) {
          validTokens.push(tokens[index]);
        } else {
          invalidTokens.push(tokens[index]);
        }
      });

      this.logger.info('Tokens validated', {
        action: 'messaging_validate_tokens',
        metadata: {
          totalTokens: tokens.length,
          validCount: validTokens.length,
          invalidCount: invalidTokens.length,
        },
      });

      return { validTokens, invalidTokens };
    } catch (error) {
      this.logger.logError(error, {
        action: 'messaging_validate_tokens_failed',
        metadata: { tokenCount: tokens.length },
      });
      throw error;
    }
  }

  // Utility methods
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Platform-specific helpers
  createAndroidConfig(options: {
    priority?: 'normal' | 'high';
    collapseKey?: string;
    ttl?: number;
    data?: { [key: string]: string };
    notification?: {
      title?: string;
      body?: string;
      icon?: string;
      color?: string;
      sound?: string;
      channelId?: string;
    };
  }): admin.messaging.AndroidConfig {
    return {
      priority: options.priority,
      collapseKey: options.collapseKey,
      ttl: options.ttl,
      data: options.data,
      notification: options.notification,
    };
  }

  createApnsConfig(options: {
    badge?: number;
    sound?: string;
    category?: string;
    threadId?: string;
    alert?: {
      title?: string;
      subtitle?: string;
      body?: string;
    };
    customData?: { [key: string]: any };
  }): admin.messaging.ApnsConfig {
    return {
      payload: {
        aps: {
          badge: options.badge,
          sound: options.sound,
          category: options.category,
          threadId: options.threadId,
          alert: options.alert,
        },
        ...options.customData,
      },
    };
  }

  createWebpushConfig(options: {
    title?: string;
    body?: string;
    icon?: string;
    badge?: string;
    image?: string;
    tag?: string;
    requireInteraction?: boolean;
    silent?: boolean;
    link?: string;
    data?: { [key: string]: string };
  }): admin.messaging.WebpushConfig {
    return {
      notification: {
        title: options.title,
        body: options.body,
        icon: options.icon,
        badge: options.badge,
        image: options.image,
        tag: options.tag,
        requireInteraction: options.requireInteraction,
        silent: options.silent,
      },
      fcmOptions: {
        link: options.link,
      },
      data: options.data,
    };
  }

  // Get the underlying Messaging instance
  getMessaging(): admin.messaging.Messaging {
    return this.messaging;
  }
}
