import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

// Shared packages
// import { LoggerModule } from '@connect-society/logger';

// Local modules
// import { AuthModule } from './auth/auth.module';
// import { FirebaseModule } from './firebase/firebase.module';
// import { HealthModule } from './modules/health/health.module';

// Guards
// import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
// import { PermissionsGuard } from './auth/guards/permissions.guard';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
