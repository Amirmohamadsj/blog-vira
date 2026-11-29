import { Module } from '@nestjs/common';
import { TagService } from './tag.service.js';
import { TagController } from './tag.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tag } from '../../core/entities/tag.entity.js';
import { JwtModuleInfra } from '../../infra/jwt/jwt.module.js';
import { RedisCacheModule } from '../../infra/cache/redis-cache.module.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RedisSessionService } from '../../infra/session/redis-session.service.js';
import { SessionService } from '../../core/auth/session-service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tag]),
    JwtModuleInfra,
    RedisCacheModule,
  ],
  providers: [
    TagService,
    AuthGuard,
    RedisSessionService,
    {
      provide: SessionService,
      useExisting: RedisSessionService,
    },
  ],
  controllers: [TagController],
  exports: [TagService],
})
export class TagModule {}