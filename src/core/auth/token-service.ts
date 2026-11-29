import { AuthTokenPayload } from '../types/auth-token-payload.type.js';

export type CreateAccessTokenPayload = Pick<
    AuthTokenPayload,
    'sub' | 'role' | 'jti' | 'sid'
>;

export abstract class TokenService {
    abstract sign(payload: CreateAccessTokenPayload): Promise<string>;

    abstract verify(token: string): Promise<AuthTokenPayload>;
}