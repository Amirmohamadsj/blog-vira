import { Injectable,Inject,UnauthorizedException,BadRequestException } from '@nestjs/common';
import bcrypt from "bcrypt"
import { UsersService } from '../users/users.service.js';
import { TokenService } from '../../core/auth/token-service.js';
import { LoginAuthModels } from '../../core/models/auth-models/login-auth.models.js';
import { CreateUserModels } from '../../core/models/user-models/create-user.models.js';
import { SessionService } from '../../core/auth/session-service.js';
import { Session } from '../../core/types/session.type.js';
import { CreateAccessTokenPayload } from '../../core/auth/token-service.js';
import { createHash, randomUUID, randomBytes } from 'node:crypto';import { ChangePasswordModels } from '../../core/models/auth-models/change-password.models.js';


@Injectable()
export class AuthService {

    @Inject(UsersService)
    private readonly usersService! : UsersService;

    @Inject(TokenService)
    private readonly tokenService! : TokenService;


    @Inject(SessionService)
    private readonly sessionService!: SessionService;

    async register(createUserModels : CreateUserModels){
        const user = await this.usersService.createUser(createUserModels)

        return user
    }


    async login(loginAuthModels: LoginAuthModels) {
        const user = await this.usersService.getUserForAuth(
            loginAuthModels.email,
        );

        if (
            !user ||
            !(await bcrypt.compare(loginAuthModels.password, user.password))
        ) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const sid = randomUUID();
        const jti = randomUUID();

        const refreshSecret = randomBytes(32).toString('base64url');

        const refreshToken = `${sid}.${refreshSecret}`;

        const refreshTokenHash = createHash('sha256')
            .update(refreshSecret)
            .digest('hex');

        const payload: CreateAccessTokenPayload = {
            sub: user.id,
            role: user.role,
            jti,
            sid,
        };

        const accessToken = await this.tokenService.sign(payload);

        const createdAt = Date.now();
        const expiresAt = createdAt + 30 * 24 * 60 * 60 * 1000;

        const session: Session = {
            sid,
            userId: user.id,
            refreshTokenHash,
            createdAt,
            expiresAt,
        };

        await this.sessionService.create(session);

        return {
            accessToken,
            refreshToken,
            expiresAt,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
            },
        };
    }


    async changePassword(
        userId: number,
        changePasswordModels: ChangePasswordModels,
    ) {
        const user = await this.usersService.getUserForPasswordChange(userId);

        if (!user) {
            throw new UnauthorizedException('User not found');
        }

        const isPasswordValid = await bcrypt.compare(
            changePasswordModels.currentPassword,
            user.password,
        );

        if (!isPasswordValid) {
            throw new UnauthorizedException('Current password is incorrect');
        }

        if (
            changePasswordModels.currentPassword ===
            changePasswordModels.newPassword
        ) {
            throw new BadRequestException(
            'New password must be different from current password',
            );
        }

        const hashedPassword = await bcrypt.hash(
            changePasswordModels.newPassword,
            10,
        );

        await this.usersService.updatePassword(userId, hashedPassword);
        

        return {
            message: 'Password changed successfully',
        };
    }



    async logout(sid: string): Promise<{ message: string }> {
        await this.sessionService.revoke(sid);

        return {
            message: 'Logged out successfully',
        };
    }

    async refresh(refreshToken: string) {
        if (!refreshToken) {
            throw new UnauthorizedException('Refresh token is required');
        }

        const [sid, refreshSecret, ...extra] = refreshToken.split('.');

        if (!sid || !refreshSecret || extra.length > 0) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const session = await this.sessionService.findById(sid);

        if (!session || session.expiresAt <= Date.now()) {
            throw new UnauthorizedException('Session expired or invalid');
        }

        let user;

        try {
            user = await this.usersService.getUser(session.userId);
        } catch {
            throw new UnauthorizedException('Invalid session');
        }

        const newRefreshSecret = randomBytes(32).toString('base64url');

        const oldRefreshTokenHash = createHash('sha256')
            .update(refreshSecret)
            .digest('hex');

        const newRefreshTokenHash = createHash('sha256')
            .update(newRefreshSecret)
            .digest('hex');

        const newRefreshToken = `${sid}.${newRefreshSecret}`;

        const payload: CreateAccessTokenPayload = {
            sub: user.id,
            role: user.role,
            jti: randomUUID(),
            sid,
        };

        const accessToken = await this.tokenService.sign(payload);

        const result = await this.sessionService.rotateRefreshToken(
            sid,
            oldRefreshTokenHash,
            newRefreshTokenHash,
        );

        if (result !== 'rotated') {
            throw new UnauthorizedException('Refresh token is invalid or reused');
        }

        return {
            accessToken,
            refreshToken: newRefreshToken,
            expiresAt: session.expiresAt,
        };
    }
}
