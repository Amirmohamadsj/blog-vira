import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../core/entities/user.entity.js';
import { JwtModuleInfra } from '../../infra/jwt/jwt.module.js';
import { RedisCacheModule } from '../../infra/cache/redis-cache.module.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RedisSessionService } from '../../infra/session/redis-session.service.js';
import { SessionService } from '../../core/auth/session-service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModuleInfra,
    RedisCacheModule,
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    AuthGuard,
    RedisSessionService,
    {
      provide: SessionService,
      useExisting: RedisSessionService,
    },
  ],
  exports: [UsersService],
})
export class UsersModule {}