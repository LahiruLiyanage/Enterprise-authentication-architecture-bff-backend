import { Injectable } from '@nestjs/common';
import type { Auth0User } from './interfaces/auth0-user.interface';

@Injectable()
export class AuthService {
  getUserInfo(user: Auth0User) {
    return {
      email: user.profile.emails?.[0]?.value || user.profile.displayName,
      name: user.profile.displayName,
      picture: user.profile.picture,
      sub: user.profile.id,
    };
  }
}
