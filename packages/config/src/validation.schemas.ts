import { IsIn, IsOptional, IsPort, IsString, IsUrl } from 'class-validator';

export class AppConfigSchema {
  @IsIn(['development', 'production', 'test'])
  @IsOptional()
  NODE_ENV?: string = 'development';

  @IsPort()
  @IsOptional()
  PORT?: string = '3000';

  @IsString()
  @IsOptional()
  API_PREFIX?: string = 'api';

  @IsString()
  @IsOptional()
  SWAGGER_PATH?: string = 'docs';
}

export class FirebaseConfigSchema {
  @IsString()
  FIREBASE_PROJECT_ID!: string;

  @IsString()
  @IsOptional()
  FIREBASE_CLIENT_EMAIL?: string;

  @IsString()
  @IsOptional()
  FIREBASE_PRIVATE_KEY?: string;

  @IsUrl()
  @IsOptional()
  FIREBASE_DATABASE_URL?: string;

  @IsString()
  @IsOptional()
  FIREBASE_STORAGE_BUCKET?: string;
}

export class JwtConfigSchema {
  @IsString()
  JWT_SECRET!: string;

  @IsString()
  @IsOptional()
  JWT_EXPIRES_IN?: string = '24h';
}

export class SentryConfigSchema {
  @IsUrl()
  @IsOptional()
  SENTRY_DSN?: string;
}
