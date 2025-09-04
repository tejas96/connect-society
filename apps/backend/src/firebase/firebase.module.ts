import { FirebaseModule as SharedFirebaseModule } from '@connect-society/firebase';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule,
    SharedFirebaseModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        projectId: configService.get('FIREBASE_PROJECT_ID'),
        clientEmail: configService.get('FIREBASE_CLIENT_EMAIL'),
        privateKey: configService.get('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
        databaseURL: configService.get('FIREBASE_DATABASE_URL'),
        storageBucket: configService.get('FIREBASE_STORAGE_BUCKET'),
        useEmulator: configService.get('NODE_ENV') === 'development',
      }),
      inject: [ConfigService],
    }),
  ],
  exports: [SharedFirebaseModule],
})
export class FirebaseModule {}
