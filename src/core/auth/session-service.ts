import { Session } from '../types/session.type.js';

export abstract class SessionService {
  abstract create(session: Session): Promise<void>;

  abstract findById(sid: string): Promise<Session | null>;

  abstract revoke(sid: string): Promise<void>;

  abstract revokeAll(userId: number): Promise<void>;

  abstract rotateRefreshToken(
    sid: string,
    oldRefreshTokenHash: string,
    newRefreshTokenHash: string,
  ): Promise<'rotated' | 'reuse' | 'invalid'>;
}