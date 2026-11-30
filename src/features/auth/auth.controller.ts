import { Controller,Body,HttpCode,Res,HttpStatus,Inject,Post, UseGuards,Req,UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginAuthModels } from '../../core/models/auth-models/login-auth.models.js';
import { CreateUserModels } from '../../core/models/user-models/create-user.models.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import type { Request } from 'express';
import { AuthTokenPayload } from '../../core/types/auth-token-payload.type.js';
import { ChangePasswordModels } from '../../core/models/auth-models/change-password.models.js';
import type { Response } from 'express';
import {ApiTags,ApiOperation,ApiBearerAuth,ApiResponse,ApiBody,ApiCookieAuth,} from '@nestjs/swagger';

type AuthenticatedRequest = Request & {
  user: AuthTokenPayload;
};

type CookieRequest = Request & {
    cookies?: Record<string, string>;
};

@ApiTags('Auth')
@Controller('auth')
export class AuthController {

    @Inject(AuthService)
    private readonly authService! : AuthService;

    private getCookieOptions(expiresAt?: number) {
        return {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            path: '/auth',
            ...(expiresAt && {
                expires: new Date(expiresAt),
            }),
        };
    }

    @ApiOperation({
        summary: 'Register a new user',
        description: 'Creates a new user account.',
    })
    @ApiBody({ type: CreateUserModels })
    @ApiResponse({
        status: 201,
        description: 'User registered successfully.',
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid input data.',
    })
    @ApiResponse({
        status: 409,
        description: 'Email already exists.',
    })
    @Post('register')
    register(@Body() createUserModels : CreateUserModels){
        return this.authService.register(createUserModels)
    }


    @ApiOperation({
        summary: 'User login',
        description: 'Authenticates a user and returns an access token.',
    })
    @ApiBody({ type: LoginAuthModels })
    @ApiResponse({
        status: 200,
        description: 'Login successful.',
    })
    @ApiResponse({
        status: 401,
        description: 'Invalid email or password.',
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid input data.',
    })
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(
        @Body() loginAuthModels: LoginAuthModels,
        @Res({ passthrough: true }) response: Response,
    ) {
        const result = await this.authService.login(loginAuthModels);

        response.cookie(
            'refresh_token',
            result.refreshToken,
            this.getCookieOptions(result.expiresAt),
        );

        const { refreshToken, expiresAt, ...safeResult } = result;

        return safeResult;
    }


    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Change user password',
        description: 'Changes the password of the authenticated user.',
    })
    @ApiBody({ type: ChangePasswordModels })
    @ApiResponse({
        status: 200,
        description: 'Password changed successfully.',
    })
    @ApiResponse({
        status: 400,
        description: 'New password must be different from current password.',
    })
    @ApiResponse({
        status: 401,
        description: 'Unauthorized or current password is incorrect.',
    })
    @UseGuards(AuthGuard)
    @Post('change-password')
    @HttpCode(HttpStatus.OK)
    async changePassword(
            @Body() body: ChangePasswordModels,
            @Req() request: AuthenticatedRequest,
        ) {
        return this.authService.changePassword(
            Number(request.user.sub),
            body,
        );
    }



    @ApiBearerAuth()
    @ApiOperation({
        summary: 'User logout',
        description: 'Revokes the current session and clears the refresh token cookie.',
    })
    @ApiResponse({
        status: 200,
        description: 'Logged out successfully.',
    })
    @ApiResponse({
        status: 401,
        description: 'Unauthorized or invalid token.',
    })
    @UseGuards(AuthGuard)
    @Post('logout')
    @HttpCode(HttpStatus.OK)
    async logout(
        @Req() request: AuthenticatedRequest,
        @Res({ passthrough: true }) response: Response,
    ) {
        const result = await this.authService.logout(request.user.sid);

        response.clearCookie(
            'refresh_token',
            this.getCookieOptions(),
        );

        return result;
}

    @ApiOperation({
        summary: 'Refresh access token',
        description: `
        Generates a new access token using the refresh token
        stored in the HttpOnly refresh_token cookie.
        The refresh token cookie is rotated after successful refresh.
        `,
    })
    @ApiResponse({
        status: 200,
        description: 'Access token refreshed successfully.',
        schema: {
            example: {
                accessToken: 'eyJhbGciOiJIUzI1NiIs...',
            },
        },
    })
    @ApiResponse({
        status: 401,
        description: 'Refresh token is missing, invalid, expired or revoked.',
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid refresh token.',
    })
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    async refresh(
        @Req() request: CookieRequest,
        @Res({ passthrough: true }) response: Response,
    ) {
        const refreshToken = request.cookies?.refresh_token;

        if (!refreshToken) {
            throw new UnauthorizedException('Refresh token is missing');
        }

        const result = await this.authService.refresh(refreshToken);

        response.cookie(
            'refresh_token',
            result.refreshToken,
            this.getCookieOptions(result.expiresAt),
        );

        return {
            accessToken: result.accessToken,
        };
    }

}
