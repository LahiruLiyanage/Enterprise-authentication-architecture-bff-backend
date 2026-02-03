import { Injectable } from '@nestjs/common';
import { PassportSerializer } from '@nestjs/passport';

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor() {
    super();
  }

  serializeUser(user: any, done: (err: Error | null, user: any) => void): void {
    console.log('SERIALIZE USER - Storing user in session');
    done(null, user);
  }

  deserializeUser(payload: any, done: (err: Error | null, user: any) => void): void {
    console.log('DESERIALIZE USER - Retrieving user from session');
    done(null, payload);
  }
}
