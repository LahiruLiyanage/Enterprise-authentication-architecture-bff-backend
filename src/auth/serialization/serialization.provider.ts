import { Injectable } from '@nestjs/common';
import passport from 'passport';

@Injectable()
export class SessionSerializer {
  constructor() {
    this.initializeSerializer();
  }

  private initializeSerializer() {
    passport.serializeUser((user: Express.User, done) => {
      done(null, user);
    });

    passport.deserializeUser((user: Express.User, done) => {
      done(null, user);
    });
  }
}
