import { JwtPayload, User } from '@connect-society/types';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from '../auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private configService: ConfigService,
    private authService: AuthService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<User & { permissions: string[] }> {
    try {
      // Get user from database
      const user = await this.authService.getUserProfile(payload.sub);
      
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      if (user.disabled) {
        throw new UnauthorizedException('User account is disabled');
      }

      // Get user permissions
      const permissions = await this.authService.getUserPermissions(user.id);

      return {
        ...user,
        permissions: permissions.map(p => p.toString()),
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
