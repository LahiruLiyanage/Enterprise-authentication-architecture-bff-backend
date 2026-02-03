import {
  Controller,
  Get,
  Req,
  Res,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import type { Auth0User } from './interfaces/auth0-user.interface';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  @Get('login')
  @UseGuards(AuthGuard('auth0'))
  login() {
    console.log('/auth/login - Initiating Auth0 login');
    // Initiates Auth0 login - Handle in Auth0
  }

  @Get('callback')
  @UseGuards(AuthGuard('auth0'))
  callback(@Req() req: Request, @Res() res: Response) {
    console.log('/auth/callback - Auth0 callback received');
    console.log('Session ID:', req.sessionID);
    console.log('isAuthenticated before login:', req.isAuthenticated?.());
    
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    
    // Explicitly call req.login() to establish session - this triggers serialization!
    req.login(req.user!, (loginErr) => {
      if (loginErr) {
        console.error('Login error:', loginErr);
        return res.status(500).send('Login failed');
      }
      
      console.log('req.login() completed');
      console.log('isAuthenticated after login:', req.isAuthenticated?.());
      
      // Now save the session
      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).send('Session save failed');
        }
        console.log('Session saved successfully');
        console.log('Redirecting to:', `${frontendUrl}/dashboard`);
        res.redirect(`${frontendUrl}/dashboard`);
      });
    });
  }

  @Get('user')
  getUser(@Req() req: Request) {
    console.log('/auth/user - Checking user authentication');
    console.log('Session ID:', req.sessionID);
    console.log('User in request:', req.user ? 'EXISTS' : 'UNDEFINED');
    console.log('isAuthenticated:', req.isAuthenticated?.());
    console.log('Cookies:', req.headers.cookie);
    
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      console.log('User NOT authenticated');
      return { authenticated: false };
    }
    
    console.log('User IS authenticated');
    return {
      authenticated: true,
      user: this.authService.getUserInfo(req.user as Auth0User),
    };
  }

  @Get('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    console.log('/auth/logout - Logging out user');
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    const auth0Domain = this.configService.get<string>('AUTH0_DOMAIN');
    const clientId = this.configService.get<string>('AUTH0_CLIENT_ID');
    
    req.logout((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send(err);
      }
      // Destroy session and redirect to Auth0 logout
      req.session.destroy((sessionErr) => {
        if (sessionErr) {
          console.error('Session destroy error:', sessionErr);
        }
        // Redirect to Auth0 logout endpoint to fully end the session
        const auth0LogoutUrl = `https://${auth0Domain}/v2/logout?client_id=${clientId}&returnTo=${encodeURIComponent(frontendUrl)}`;
        res.redirect(auth0LogoutUrl);
      });
    });
  }
}
