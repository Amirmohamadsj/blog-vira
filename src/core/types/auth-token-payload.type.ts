export type AuthTokenPayload = {
  sub: number;
  role: 'user' | 'admin';
  jti: string;
  sid: string;
  token_use: 'access';
  iat: number;
  exp: number;
};