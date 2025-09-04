import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsObject, IsOptional, IsPhoneNumber, IsString, IsUrl, ValidateNested } from 'class-validator';

class UserPreferencesDto {
  @ApiProperty({ description: 'UI theme preference', enum: ['light', 'dark', 'auto'], required: false })
  @IsOptional()
  @IsString()
  theme?: 'light' | 'dark' | 'auto';

  @ApiProperty({ description: 'Language preference', example: 'en', required: false })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiProperty({ description: 'Notification preferences', required: false })
  @IsOptional()
  @IsObject()
  notifications?: {
    email?: boolean;
    push?: boolean;
    sms?: boolean;
    inApp?: boolean;
  };

  @ApiProperty({ description: 'Privacy settings', required: false })
  @IsOptional()
  @IsObject()
  privacy?: {
    profileVisibility?: 'public' | 'friends' | 'private';
    showEmail?: boolean;
    showPhone?: boolean;
    allowMessages?: boolean;
  };
}

class UserProfileDto {
  @ApiProperty({ description: 'First name', example: 'John', required: false })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiProperty({ description: 'Last name', example: 'Doe', required: false })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiProperty({ description: 'User bio', example: 'Software developer passionate about technology', required: false })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiProperty({ description: 'Website URL', example: 'https://johndoe.com', required: false })
  @IsOptional()
  @IsUrl()
  website?: string;

  @ApiProperty({ description: 'Location', example: 'San Francisco, CA', required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ description: 'Date of birth', example: '1990-01-01', required: false })
  @IsOptional()
  @IsString()
  dateOfBirth?: string;

  @ApiProperty({ description: 'User preferences', required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => UserPreferencesDto)
  preferences?: UserPreferencesDto;
}

export class UpdateProfileDto {
  @ApiProperty({ description: 'Display name', example: 'John Doe', required: false })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({ description: 'Photo URL', example: 'https://example.com/photo.jpg', required: false })
  @IsOptional()
  @IsUrl()
  photoURL?: string;

  @ApiProperty({ description: 'Phone number', example: '+1234567890', required: false })
  @IsOptional()
  @IsPhoneNumber()
  phoneNumber?: string;

  @ApiProperty({ description: 'User profile information', required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => UserProfileDto)
  profile?: UserProfileDto;
}
