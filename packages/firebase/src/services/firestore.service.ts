// Simple logger interface for Firebase package
interface LoggerService {
  logDbOperation(operation: string, collection: string, duration: number, metadata?: any): void;
  logError(error: any, metadata?: any): void;
}
import { Inject, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FIREBASE_ADMIN_TOKEN } from '../firebase.module';
import { CreateDocumentOptions, QueryOptions, UpdateDocumentOptions } from '../interfaces';

@Injectable()
export class FirestoreService {
  private readonly db: FirebaseFirestore.Firestore;

  constructor(
    @Inject(FIREBASE_ADMIN_TOKEN) private readonly firebaseApp: admin.app.App,
    @Inject('LoggerService') private readonly logger: LoggerService
  ) {
    this.db = firebaseApp.firestore();
  }

  // Document operations
  async createDocument(
    collection: string,
    documentId: string,
    data: any,
    options?: CreateDocumentOptions
  ): Promise<void> {
    const startTime = Date.now();

    try {
      const docRef = this.db.collection(collection).doc(documentId);

      if (options?.merge || options?.mergeFields) {
        await docRef.set(data, options);
      } else {
        await docRef.set(data);
      }

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('create', collection, duration);
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_create',
        metadata: { collection, documentId },
      });
      throw error;
    }
  }

  async getDocument<T = any>(collection: string, documentId: string): Promise<T | null> {
    const startTime = Date.now();

    try {
      const docRef = this.db.collection(collection).doc(documentId);
      const doc = await docRef.get();

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('get', collection, duration);

      if (!doc.exists) {
        return null;
      }

      return {
        id: doc.id,
        ...doc.data(),
      } as T;
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_get',
        metadata: { collection, documentId },
      });
      throw error;
    }
  }

  async updateDocument(
    collection: string,
    documentId: string,
    data: any,
    options?: UpdateDocumentOptions
  ): Promise<void> {
    const startTime = Date.now();

    try {
      const docRef = this.db.collection(collection).doc(documentId);

      if (options?.merge || options?.mergeFields) {
        await docRef.set(data, options);
      } else {
        await docRef.update(data);
      }

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('update', collection, duration);
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_update',
        metadata: { collection, documentId },
      });
      throw error;
    }
  }

  async deleteDocument(collection: string, documentId: string): Promise<void> {
    const startTime = Date.now();

    try {
      const docRef = this.db.collection(collection).doc(documentId);
      await docRef.delete();

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('delete', collection, duration);
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_delete',
        metadata: { collection, documentId },
      });
      throw error;
    }
  }

  // Collection operations
  async getCollection<T = any>(collection: string, options?: QueryOptions): Promise<T[]> {
    const startTime = Date.now();

    try {
      let query: FirebaseFirestore.Query = this.db.collection(collection);

      // Apply filters
      if (options?.where) {
        for (const condition of options.where) {
          query = query.where(
            condition.field,
            condition.operator as FirebaseFirestore.WhereFilterOp,
            condition.value
          );
        }
      }

      // Apply ordering
      if (options?.orderBy) {
        for (const order of options.orderBy) {
          query = query.orderBy(order.field, order.direction);
        }
      }

      // Apply pagination
      if (options?.startAfter) {
        query = query.startAfter(options.startAfter);
      }

      if (options?.endBefore) {
        query = query.endBefore(options.endBefore);
      }

      if (options?.offset) {
        query = query.offset(options.offset);
      }

      if (options?.limit) {
        query = query.limit(options.limit);
      }

      const snapshot = await query.get();

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('query', collection, duration);

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as T[];
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_query',
        metadata: { collection, options },
      });
      throw error;
    }
  }

  async addDocument<T = any>(collection: string, data: any): Promise<string> {
    const startTime = Date.now();

    try {
      const docRef = await this.db.collection(collection).add(data);

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('add', collection, duration);

      return docRef.id;
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_add',
        metadata: { collection },
      });
      throw error;
    }
  }

  // Batch operations
  async batchWrite(
    operations: Array<{
      operation: 'create' | 'update' | 'delete';
      collection: string;
      documentId: string;
      data?: any;
      options?: CreateDocumentOptions | UpdateDocumentOptions;
    }>
  ): Promise<void> {
    const startTime = Date.now();

    try {
      const batch = this.db.batch();

      for (const op of operations) {
        const docRef = this.db.collection(op.collection).doc(op.documentId);

        switch (op.operation) {
          case 'create':
            if (op.options?.merge || op.options?.mergeFields) {
              batch.set(docRef, op.data, op.options);
            } else {
              batch.set(docRef, op.data);
            }
            break;
          case 'update':
            if (op.options?.merge || op.options?.mergeFields) {
              batch.set(docRef, op.data, op.options);
            } else {
              batch.update(docRef, op.data);
            }
            break;
          case 'delete':
            batch.delete(docRef);
            break;
        }
      }

      await batch.commit();

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('batch', 'multiple', duration, {
        metadata: { operationCount: operations.length },
      });
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_batch',
        metadata: { operationCount: operations.length },
      });
      throw error;
    }
  }

  // Transaction operations
  async runTransaction<T>(
    updateFunction: (transaction: FirebaseFirestore.Transaction) => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();

    try {
      const result = await this.db.runTransaction(updateFunction);

      const duration = Date.now() - startTime;
      this.logger.logDbOperation('transaction', 'multiple', duration);

      return result;
    } catch (error) {
      this.logger.logError(error, {
        action: 'firestore_transaction',
      });
      throw error;
    }
  }

  // Utility methods
  createDocumentReference(
    collection: string,
    documentId?: string
  ): FirebaseFirestore.DocumentReference {
    if (documentId) {
      return this.db.collection(collection).doc(documentId);
    }
    return this.db.collection(collection).doc();
  }

  createCollectionReference(collection: string): FirebaseFirestore.CollectionReference {
    return this.db.collection(collection);
  }

  // Real-time listeners
  onDocumentSnapshot(
    collection: string,
    documentId: string,
    callback: (data: any) => void,
    errorCallback?: (error: Error) => void
  ): () => void {
    const docRef = this.db.collection(collection).doc(documentId);

    return docRef.onSnapshot(
      doc => {
        if (doc.exists) {
          callback({
            id: doc.id,
            ...doc.data(),
          });
        } else {
          callback(null);
        }
      },
      error => {
        this.logger.logError(error, {
          action: 'firestore_snapshot',
          metadata: { collection, documentId },
        });
        if (errorCallback) {
          errorCallback(error);
        }
      }
    );
  }

  onCollectionSnapshot(
    collection: string,
    callback: (data: any[]) => void,
    options?: QueryOptions,
    errorCallback?: (error: Error) => void
  ): () => void {
    let query: FirebaseFirestore.Query = this.db.collection(collection);

    // Apply query options
    if (options?.where) {
      for (const condition of options.where) {
        query = query.where(
          condition.field,
          condition.operator as FirebaseFirestore.WhereFilterOp,
          condition.value
        );
      }
    }

    if (options?.orderBy) {
      for (const order of options.orderBy) {
        query = query.orderBy(order.field, order.direction);
      }
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    return query.onSnapshot(
      snapshot => {
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
        callback(data);
      },
      error => {
        this.logger.logError(error, {
          action: 'firestore_collection_snapshot',
          metadata: { collection, options },
        });
        if (errorCallback) {
          errorCallback(error);
        }
      }
    );
  }

  // Get the underlying Firestore instance
  getFirestore(): FirebaseFirestore.Firestore {
    return this.db;
  }
}
