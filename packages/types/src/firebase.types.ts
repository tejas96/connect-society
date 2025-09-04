export interface FirebaseConfig {
  projectId: string;
  clientEmail?: string;
  privateKey?: string;
  databaseURL?: string;
  storageBucket?: string;
  useEmulator?: boolean;
}

export interface FirebaseUser {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
  emailVerified: boolean;
  disabled: boolean;
  customClaims?: Record<string, any>;
  metadata?: {
    creationTime: string;
    lastSignInTime: string;
  };
}

export interface FirestoreDocument {
  id: string;
  [key: string]: any;
}

export interface FirestoreCollection<T = any> {
  docs: T[];
  empty: boolean;
  size: number;
}
