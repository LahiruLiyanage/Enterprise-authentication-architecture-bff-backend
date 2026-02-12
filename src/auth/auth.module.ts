import { forwardRef, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Auth0Strategy } from './stratergies/auth0.strategy';
import { SessionSerializer } from './serialization/serialization.provider';
import { Auth0ManagementService } from './services/auth0-management.service';
import { UsersModule } from 'src/users/users.module';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [
    PassportModule.register({ session: true }),
    forwardRef(() => UsersModule), // Forward reference to break circular dependency
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    Auth0Strategy,
    SessionSerializer,
    Auth0ManagementService,
    RolesGuard,
  ],
  exports: [AuthService, Auth0ManagementService, RolesGuard],
})
export class AuthModule {}
