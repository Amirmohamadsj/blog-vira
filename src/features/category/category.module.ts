import { Module } from '@nestjs/common';
import { CategoriesService } from './category.service.js';
import { CategoriesController } from './category.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../../core/entities/category.entity.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { JwtModuleInfra } from '../../infra/jwt/jwt.module.js';
import { RedisCacheModule } from '../../infra/cache/redis-cache.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { RedisSessionService } from '../../infra/session/redis-session.service.js';
import { SessionService } from '../../core/auth/session-service.js';


@Module({
  imports:[TypeOrmModule.forFeature([Category]),
  JwtModuleInfra,AuthModule,RedisCacheModule],
  providers: [
    CategoriesService,
    AuthGuard,
    RedisSessionService,
    {
      provide: SessionService,
      useExisting: RedisSessionService,
    },
  ],
  controllers: [CategoriesController],
  exports : [CategoriesService]
})
export class CategoryModule {}
