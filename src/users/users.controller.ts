import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { AuthenticatedGuard } from 'src/auth/guards/authenticated.guard';
import { OptionalAuthGuard } from 'src/auth/guards/optional-auth.guard';
import type { Auth0User } from 'src/auth/interfaces/auth0-user.interface';

@Controller('users')
export class UsersController {
  // Public endpoint - anyone can access
  @Get('public')
  getPublicData() {
    return {
      message: 'This is public data',
      timestamp: new Date().toISOString(),
    };
  }

  // Protected endpoint - requires authentication
  @Get('profile')
  @UseGuards(AuthenticatedGuard)
  getProfile(@CurrentUser() user: Auth0User) {
    return {
      email: user.profile.emails?.[0]?.value || user.profile.displayName,
      name: user.profile.displayName,
      picture: user.profile.picture,
      sub: user.profile.id,
    };
  }

  // Optional auth endpoint - works for both authenticated and guest users
  @Get('greeting')
  @UseGuards(OptionalAuthGuard)
  getGreeting(@CurrentUser() user?: Auth0User) {
    if (user) {
      return {
        message: `Hello, ${user.profile.displayName || 'User'}!`,
        authenticated: true,
      };
    }
    return {
      message: 'Hello, Guest!',
      authenticated: false,
    };
  }

  // Protected endpoint - get user's dashboard data
  @Get('dashboard')
  @UseGuards(AuthenticatedGuard)
  getDashboard(@CurrentUser() user: Auth0User) {
    return {
      user: {
        name: user.profile.displayName,
        email: user.profile.emails?.[0]?.value,
      },
      stats: {
        loginCount: 1,
        lastLogin: new Date().toISOString(),
      },
      message: 'Welcome to your dashboard!',
    };
  }
}
