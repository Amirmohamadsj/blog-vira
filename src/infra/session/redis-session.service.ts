import { Injectable, Inject } from '@nestjs/common';
import { CacheService } from '../../core/cache/cache.service.js';
import { SessionService } from '../../core/auth/session-service.js';
import { Session } from '../../core/types/session.type.js';

@Injectable()
export class RedisSessionService extends SessionService {

    @Inject(CacheService)
    private readonly cacheService!: CacheService;

    async create(session: Session): Promise<void> {
        if (!Number.isFinite(session.expiresAt)) {
            throw new Error('Invalid session expiration time');
        }
        
        const sessionKey = `auth:session:${session.sid}`;
        const userSessionsKey = `auth:user-sessions:${session.userId}`;
        const ttlSeconds = Math.ceil(
            (session.expiresAt - Date.now()) / 1000,
        );

        if (ttlSeconds <= 0) {
            throw new Error('Cannot create an expired session');
        }
        

        const script = `
            if redis.call('EXISTS', KEYS[1]) == 1 then
            return 0
            end

            redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
            redis.call('SADD', KEYS[2], ARGV[3])

            return 1
        `;

        const result = await this.cacheService.eval(
            script,
            [sessionKey, userSessionsKey],
            [JSON.stringify(session), String(ttlSeconds), session.sid],
        );

        if (Number(result) !== 1) {
            throw new Error('Session already exists');
        }
    }

    async findById(sid: string): Promise<Session | null> {
        const sessionKey = `auth:session:${sid}`;

        const sessionData = await this.cacheService.get(sessionKey);

        if (!sessionData) {
            return null;
        }

        return JSON.parse(sessionData) as Session;
    }


    async revoke(sid: string): Promise<void> {
        const sessionKey = `auth:session:${sid}`;
        const usedRefreshKey = `auth:used-refresh:${sid}`;

        const script = `
            local sessionData = redis.call('GET', KEYS[1])

            if not sessionData then
                redis.call('DEL', KEYS[2])
                return 0
            end

            local session = cjson.decode(sessionData)

            local userSessionsKey =
                'auth:user-sessions:' .. session.userId

            redis.call('DEL', KEYS[1])
            redis.call('DEL', KEYS[2])
            redis.call('SREM', userSessionsKey, ARGV[1])

            return 1
        `;

        await this.cacheService.eval(
            script,
            [sessionKey, usedRefreshKey],
            [sid],
        );
    }

    async revokeAll(userId: number): Promise<void> {
        const userSessionsKey = `auth:user-sessions:${userId}`;

        const script = `
            local sessionIds = redis.call('SMEMBERS', KEYS[1])

            for _, sid in ipairs(sessionIds) do
                redis.call('DEL', 'auth:session:' .. sid)
                redis.call('DEL', 'auth:used-refresh:' .. sid)
            end

            redis.call('DEL', KEYS[1])

            return #sessionIds
        `;

        await this.cacheService.eval(
            script,
            [userSessionsKey],
            [],
        );
    }

    async rotateRefreshToken(
        sid: string,
        oldRefreshTokenHash: string,
        newRefreshTokenHash: string,
    ): Promise<'rotated' | 'reuse' | 'invalid'> {
        const sessionKey = `auth:session:${sid}`;
        const usedRefreshKey = `auth:used-refresh:${sid}`;

        const script = `
            local sessionData = redis.call('GET', KEYS[1])

            if not sessionData then
                return 'invalid'
            end

            local session = cjson.decode(sessionData)

            if session.refreshTokenHash == ARGV[1] then

                redis.call('SADD', KEYS[2], ARGV[1])

                local ttl = redis.call('PTTL', KEYS[1])

                if ttl > 0 then
                    redis.call('EXPIRE', KEYS[2], ttl)
                end

                session.refreshTokenHash = ARGV[2]

                redis.call(
                    'SET',
                    KEYS[1],
                    cjson.encode(session),
                    'KEEPTTL'
                )

                return 'rotated'
            end

            if redis.call('SISMEMBER', KEYS[2], ARGV[1]) == 1 then

                local userSessionsKey =
                    'auth:user-sessions:' .. session.userId

                redis.call('DEL', KEYS[1])
                redis.call('DEL', KEYS[2])
                redis.call('SREM', userSessionsKey, ARGV[3])

                return 'reuse'
            end

            return 'invalid'
        `;

        const result = await this.cacheService.eval(
            script,
            [sessionKey, usedRefreshKey],
            [
                oldRefreshTokenHash,
                newRefreshTokenHash,
                sid,
            ],
        );

        return result as 'rotated' | 'reuse' | 'invalid';
    }
}
