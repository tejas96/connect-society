export const environment = {
  production: false,
  development: true,
  nodeEnv: 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  apiPrefix: process.env.API_PREFIX || 'api',
  swaggerPath: process.env.SWAGGER_PATH || 'docs',
  corsOrigin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000', 'http://localhost:4200'],
  
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || 'demo-project',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    databaseURL: process.env.FIREBASE_DATABASE_URL || 'http://localhost:9000',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'demo-project.appspot.com',
    useEmulator: true,
  },
  
  jwt: {
    secret: process.env.JWT_SECRET || 'development-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  
  sentry: {
    dsn: process.env.SENTRY_DSN,
    enabled: false,
  },
  
  metrics: {
    port: parseInt(process.env.METRICS_PORT, 10) || 9090,
    path: process.env.METRICS_PATH || '/metrics',
  },
};
