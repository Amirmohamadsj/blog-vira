import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { TokenService } from '../../core/auth/token-service.js';
import { SessionService } from '../../core/auth/session-service.js';
import type { AuthTokenPayload } from '../../core/types/auth-token-payload.type.js';

type AuthenticatedRequest = Request & {
  user: AuthTokenPayload;
};

@Injectable()
export class AuthGuard implements CanActivate {
  @Inject(TokenService)
  private readonly tokenService!: TokenService;

  @Inject(SessionService)
  private readonly sessionService!: SessionService;

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authorization = request.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid token');
    }

    const token = authorization.slice(7);

    let payload: AuthTokenPayload;

    try {
      payload = await this.tokenService.verify(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const session = await this.sessionService.findById(payload.sid);

    if (
      !session ||
      session.expiresAt <= Date.now() ||
      session.userId !== payload.sub
    ) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    request.user = payload;

    return true;
  }
}