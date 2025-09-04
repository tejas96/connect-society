export const environment = {
  production: true,
  development: false,
  nodeEnv: 'production',
  port: parseInt(process.env.PORT, 10) || 3000,
  apiPrefix: process.env.API_PREFIX || 'api',
  swaggerPath: process.env.SWAGGER_PATH || 'docs',
  corsOrigin: process.env.CORS_ORIGIN?.split(',') || ['https://your-frontend-domain.com'],

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    databaseURL: process.env.FIREBASE_DATABASE_URL,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    useEmulator: false,
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },

  sentry: {
    dsn: process.env.SENTRY_DSN,
    enabled: true,
  },

  metrics: {
    port: parseInt(process.env.METRICS_PORT, 10) || 9090,
    path: process.env.METRICS_PATH || '/metrics',
  },
};
