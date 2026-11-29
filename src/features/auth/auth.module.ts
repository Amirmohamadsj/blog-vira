import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UsersModule } from '../users/users.module.js';
import { JwtModuleInfra } from '../../infra/jwt/jwt.module.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { RedisCacheModule } from '../../infra/cache/redis-cache.module.js';
import { RedisSessionService } from '../../infra/session/redis-session.service.js';
import { SessionService } from '../../core/auth/session-service.js';
@Module({
  imports: [
    JwtModuleInfra,
    UsersModule,
    RedisCacheModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthGuard,
    RolesGuard,
    RedisSessionService,
    {
      provide: SessionService,
      useExisting: RedisSessionService,
    },
  ],
  exports: [
    AuthService,
    AuthGuard,
    RolesGuard,
    SessionService
  ],
})
export class AuthModule {}