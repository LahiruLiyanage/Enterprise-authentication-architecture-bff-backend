import {
  Injectable,
  CanActivate,
  ExecutionContext,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsersService } from 'src/users/users.service';
import { Auth0User } from '../interfaces/auth0-user.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(
    private reflector: Reflector,
    private usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Get required roles from the @Roles() decorator
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no @Roles() decorator, allow access (just needs authentication)
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const request = context.switchToHttp().getRequest();
    const auth0User = request.user as Auth0User;
    if (!auth0User) {
      throw new ForbiddenException('Not authenticated');
    }

    // Look up the user's role in MongoDB
    const dbUser = await this.usersService.findByAuth0Id(auth0User.profile.id);
    if (!dbUser) {
      throw new ForbiddenException('User not found in database');
    }

    // Check if user's role matches any required role
    const hasRole = requiredRoles.includes(dbUser.role);
    if (!hasRole) {
      this.logger.warn(
        `User ${dbUser.email} with role '${dbUser.role}' tried to access resource requiring: [${requiredRoles.join(', ')}]`,
      );
      throw new ForbiddenException(
        `Access denied. Required roles: ${requiredRoles.join(', ')}`,
      );
    }
    return true;
  }
}
