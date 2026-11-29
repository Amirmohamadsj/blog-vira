import {
  Injectable,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import {CreateAccessTokenPayload,TokenService} from '../../../core/auth/token-service.js';

import { AuthTokenPayload } from '../../../core/types/auth-token-payload.type.js';

@Injectable()
export class JwtTokenService extends TokenService {
  @Inject(JwtService)
  private readonly jwtService!: JwtService;

  async sign(payload: CreateAccessTokenPayload): Promise<string> {
    return this.jwtService.signAsync({
      ...payload,
      token_use: 'access',
    });
  }

  async verify(token: string): Promise<AuthTokenPayload> {
    let payload: AuthTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<AuthTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (
      payload.token_use !== 'access' ||
      typeof payload.sub !== 'number' ||
      !['user', 'admin'].includes(payload.role) ||
      typeof payload.jti !== 'string' ||
      !payload.jti ||
      typeof payload.sid !== 'string' ||
      !payload.sid ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number'
    ) {
      throw new UnauthorizedException('Invalid access token payload');
    }

    return payload;
  }
}