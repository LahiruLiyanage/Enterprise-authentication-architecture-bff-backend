/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/require-await */
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type StrategyOption } from 'passport-auth0';
import { ConfigService } from '@nestjs/config';
import { Profile } from 'passport';

@Injectable()
export class Auth0Strategy extends PassportStrategy(Strategy, 'auth0') {
  constructor(private configService: ConfigService) {
    super({
      domain: configService.get<string>('AUTH0_DOMAIN')!,
      clientID: configService.get<string>('AUTH0_CLIENT_ID')!,
      clientSecret: configService.get<string>('AUTH0_CLIENT_SECRET')!,
      callbackURL: configService.get<string>('AUTH0_CALLBACK_URL')!,
      scope: 'openid profile email',
    } as StrategyOption);
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    extraParams: any,
    profile: Profile,
  ): Promise<any> {
    return {
      accessToken,
      refreshToken,
      profile,
    };
  }
}
