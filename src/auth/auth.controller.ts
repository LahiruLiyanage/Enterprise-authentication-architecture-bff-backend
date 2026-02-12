import {
  Controller,
  Get,
  Req,
  Res,
  UseGuards,
  HttpStatus,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import type { Auth0User } from './interfaces/auth0-user.interface';
import { UsersService } from 'src/users/users.service';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private authService: AuthService,
    private configService: ConfigService,
    @Inject(forwardRef(() => UsersService)) // Forward reference injection
    private usersService: UsersService,
  ) {}

  @Get('login')
  @UseGuards(AuthGuard('auth0'))
  login() {
    // Initiates Auth0 login - Handle in Auth0
  }

  @Get('callback')
  @UseGuards(AuthGuard('auth0'))
  async callback(@Req() req: Request, @Res() res: Response) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    const auth0User = req.user as Auth0User;

    try {
      // Look up user in MongoDB by Auth0 ID
      let dbUser = await this.usersService.findByAuth0Id(auth0User.profile.id);

      if (!dbUser) {
        // AUTO-CREATE: First login - create user in MongoDB from Auth0 profile
        this.logger.log(
          `First login for ${auth0User.profile.id}. Auto-creating user in MongoDB.`,
        );
        const email = auth0User.profile.emails?.[0]?.value || '';
        const firstName =
          auth0User.profile.name?.givenName ||
          auth0User.profile.displayName ||
          'User';
        const lastName = auth0User.profile.name?.familyName || '';

        dbUser = await this.usersService.create(auth0User.profile.id, {
          email,
          password: 'not-stored', // Won't be saved in MongoDB anyway
          firstName,
          lastName,
          role: 'user', // Default role for self-registered users
        });
      }
      // Update last login timestamp
      await this.usersService.updateLastLogin(auth0User.profile.id);
      this.logger.log(`User logged in: ${dbUser.email}`);
    } catch (error) {
      this.logger.error(`Error during callback: ${error}`);
    }

    // Establish session (tokens stored server-side)
    req.login(req.user!, (loginErr) => {
      if (loginErr) {
        this.logger.error(`Login error: ${loginErr}`);
        return res.status(500).send('Login failed');
      }

      // Save session and redirect to frontend
      req.session.save((err) => {
        if (err) {
          this.logger.error(`Session save error: ${err}`);
          return res.status(500).send('Session save failed');
        }
        res.redirect(`${frontendUrl}/dashboard`);
      });
    });
  }

  @Get('user')
  async getUser(@Req() req: Request) {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return { authenticated: false };
    }

    const auth0User = req.user as Auth0User;

    try {
      const dbUser = await this.usersService.findByAuth0Id(
        auth0User.profile.id,
      );

      if (!dbUser) {
        return { authenticated: false };
      }

      return {
        authenticated: true,
        user: {
          id: dbUser._id,
          email: dbUser.email,
          firstName: dbUser.firstName,
          lastName: dbUser.lastName,
          fullName: `${dbUser.firstName} ${dbUser.lastName}`,
          picture: dbUser.profileImage || auth0User.profile.picture,
          role: dbUser.role,
          auth0Id: dbUser.auth0Id,
        },
      };
    } catch (error) {
      this.logger.error(`Error getting user: ${error}`);
      return {
        authenticated: true,
        user: this.authService.getUserInfo(auth0User),
      };
    }
  }

  @Get('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const auth0Domain = this.configService.get<string>('AUTH0_DOMAIN');
    const clientId = this.configService.get<string>('AUTH0_CLIENT_ID');

    req.logout((err) => {
      if (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send(err);
      }
      // Destroy session (clears server-side data and cookie)
      req.session.destroy((sessionErr) => {
        if (sessionErr) {
          this.logger.error(`Session destroy error: ${sessionErr}`);
        }
        // Redirect to Auth0 logout to end Auth0 session
        const auth0LogoutUrl = `https://${auth0Domain}/v2/logout?client_id=${clientId}&returnTo=${encodeURIComponent(frontendUrl)}`;
        res.redirect(auth0LogoutUrl);
      });
    });
  }
}
