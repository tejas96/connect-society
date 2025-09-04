// Simple local type definition
export interface FirebaseConfig {
  projectId: string;
  clientEmail?: string;
  privateKey?: string;
  databaseURL?: string;
  storageBucket?: string;
  useEmulator?: boolean;
}

export interface FirebaseModuleOptions extends FirebaseConfig {
  global?: boolean;
}

export interface FirebaseModuleAsyncOptions {
  useFactory: (...args: any[]) => Promise<FirebaseModuleOptions> | FirebaseModuleOptions;
  inject?: any[];
  global?: boolean;
}

// Firestore service interfaces
export interface CreateDocumentOptions {
  merge?: boolean;
  mergeFields?: string[];
}

export interface UpdateDocumentOptions {
  merge?: boolean;
  mergeFields?: string[];
}

export interface QueryOptions {
  limit?: number;
  offset?: number;
  orderBy?: Array<{ field: string; direction: 'asc' | 'desc' }>;
  where?: Array<{
    field: string;
    operator: FirestoreOperator;
    value: any;
  }>;
  startAfter?: any;
  endBefore?: any;
}

export type FirestoreOperator =
  | '<'
  | '<='
  | '=='
  | '!='
  | '>='
  | '>'
  | 'array-contains'
  | 'array-contains-any'
  | 'in'
  | 'not-in';

// Auth service interfaces
export interface CreateUserOptions {
  email: string;
  password?: string;
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
  disabled?: boolean;
  emailVerified?: boolean;
}

export interface UpdateUserOptions {
  email?: string;
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
  disabled?: boolean;
  emailVerified?: boolean;
  password?: string;
}

export interface CustomClaims {
  [key: string]: any;
}

// Storage service interfaces
export interface UploadFileOptions {
  destination?: string;
  metadata?: { [key: string]: string };
  public?: boolean;
  resumable?: boolean;
  validation?: boolean;
}

export interface FileMetadata {
  name: string;
  bucket: string;
  generation: string;
  contentType: string;
  size: number;
  md5Hash: string;
  crc32c: string;
  etag: string;
  timeCreated: Date;
  updated: Date;
  downloadURL?: string;
}

// Messaging service interfaces
export interface SendMessageOptions {
  token?: string;
  topic?: string;
  condition?: string;
  notification: {
    title: string;
    body: string;
    imageUrl?: string;
  };
  data?: { [key: string]: string };
  android?: AndroidConfig;
  apns?: ApnsConfig;
  webpush?: WebpushConfig;
}

export interface AndroidConfig {
  collapseKey?: string;
  priority?: 'normal' | 'high';
  ttl?: number;
  data?: { [key: string]: string };
  notification?: {
    title?: string;
    body?: string;
    icon?: string;
    color?: string;
    sound?: string;
    tag?: string;
    clickAction?: string;
    channelId?: string;
  };
}

export interface ApnsConfig {
  headers?: { [key: string]: string };
  payload?: {
    aps: {
      alert?: string | ApnsAlert;
      badge?: number;
      sound?: string;
      contentAvailable?: boolean;
      category?: string;
      threadId?: string;
    };
    [key: string]: any;
  };
}

export interface ApnsAlert {
  title?: string;
  subtitle?: string;
  body?: string;
  locKey?: string;
  locArgs?: string[];
}

export interface WebpushConfig {
  headers?: { [key: string]: string };
  data?: { [key: string]: string };
  notification?: {
    title?: string;
    body?: string;
    icon?: string;
    badge?: string;
    image?: string;
    tag?: string;
    requireInteraction?: boolean;
    silent?: boolean;
  };
}

export interface BatchResponse {
  responses: Array<{
    success: boolean;
    messageId?: string;
    error?: Error;
  }>;
  successCount: number;
  failureCount: number;
}
