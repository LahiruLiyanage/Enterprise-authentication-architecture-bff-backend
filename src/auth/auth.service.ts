/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
  getUserInfo(user: any) {
    return {
      email: user.profile.emails?.[0]?.value || user.profile.displayName,
      name: user.profile.displayName,
      picture: user.profile.picture,
      sub: user.profile.id,
    };
  }
}
