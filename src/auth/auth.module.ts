import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Auth0Strategy } from './stratergies/auth0.strategy';
import { SessionSerializer } from './serialization/serialization.provider';
import { Auth0ManagementService } from './services/auth0-management.service';

@Module({
  imports: [PassportModule.register({ session: true })],
  controllers: [AuthController],
  providers: [
    AuthService,
    Auth0Strategy,
    SessionSerializer,
    Auth0ManagementService,
  ],
  exports: [AuthService, Auth0ManagementService],
})
export class AuthModule {}
