import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import {Redis} from 'ioredis';
import { CacheService } from '../../core/cache/cache.service.js';

@Injectable()
export class RedisCacheService
  extends CacheService
  implements OnModuleDestroy
{
  @Inject('REDIS_CLIENT')
  private readonly redis!: Redis;

  async get(key: string): Promise<string | null> {
    return this.redis.get(key);
  }

  async set(
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.redis.set(key, value, 'EX', ttlSeconds);
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
  }

  async setIfNotExists(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    
    const result = await this.redis.set(key,value,'EX',ttlSeconds,'NX')

    return result === 'OK';
  }

    async eval(
      script: string,
      keys: string[],
      args: string[],
  ): Promise<unknown> {
      return this.redis.eval(
          script,
          keys.length,
          ...keys,
          ...args,
      );
  }

  async sAdd(key: string, member: string): Promise<void> {
      await this.redis.sadd(key, member);
  }

  async sMembers(key: string): Promise<string[]> {
      return this.redis.smembers(key);
  }

  async sRem(key: string, member: string): Promise<void> {
      await this.redis.srem(key, member);
  }

  async delByPattern(pattern: string): Promise<void> {
    let cursor = '0';

    do {
      const [nextCursor, keys] = await this.redis.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );

      cursor = nextCursor;

      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } while (cursor !== '0');
  }
}
