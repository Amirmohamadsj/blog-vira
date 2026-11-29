export type Session = {
    sid: string;

    userId: number;

    refreshTokenHash: string;

    createdAt: number;

    expiresAt: number;
};