import { Module } from '@nestjs/common';
import { JwtTokenService } from './jwt-token/jwt-token.service.js';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { TokenService } from '../../core/auth/token-service.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],

      useFactory: (configService: ConfigService): JwtModuleOptions => {
        const issuer = configService.getOrThrow<string>('JWT_ISSUER');
        const audience = configService.getOrThrow<string>('JWT_AUDIENCE');

        return {
          secret: configService.getOrThrow<string>('JWT_SECRET'),

          signOptions: {
            algorithm: 'HS256',
            expiresIn: configService.getOrThrow<string>('JWT_EXPIRES_IN') as NonNullable<
              JwtModuleOptions['signOptions']
            >['expiresIn'],
            issuer,
            audience,
          },

          verifyOptions: {
            algorithms: ['HS256'],
            issuer,
            audience,
          },
        };
      },
    }),
  ],

  providers: [
    JwtTokenService,
    {
      provide: TokenService,
      useExisting: JwtTokenService,
    },
  ],

  exports: [TokenService],
})
export class JwtModuleInfra {}