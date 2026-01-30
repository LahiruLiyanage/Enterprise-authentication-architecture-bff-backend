import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    // Need to remove this in future
    console.log(
      'OptionalAuthGuard - isAuthenticated:',
      request.isAuthenticated?.(),
    );
    // Always return true, but user info will be available if authenticated
    return true;
  }
}
