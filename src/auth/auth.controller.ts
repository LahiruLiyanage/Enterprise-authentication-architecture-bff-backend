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
    // Initiates Auth0 login
  }

  @Get('callback')
  @UseGuards(AuthGuard('auth0'))
  callback(@Req() req: Request, @Res() res: Response) {
    // After successful authentication, redirect to frontend
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    res.redirect(`${frontendUrl}/dashboard`);
  }

  @Get('user')
  getUser(@Req() req: Request) {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return { authenticated: false };
    }
    return {
      authenticated: true,
      user: this.authService.getUserInfo(req.user as Auth0User),
    };
  }

  @Get('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:4200';
    req.logout((err) => {
      if (err) {
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send(err);
      }
      res.redirect(frontendUrl);
    });
  }
}
