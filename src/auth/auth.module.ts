import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Auth0Strategy } from './stratergies/auth0.strategy';
import { SessionSerializer } from './serialization/serialization.provider';

@Module({
  imports: [PassportModule.register({ session: true })],
  controllers: [AuthController],
  providers: [AuthService, Auth0Strategy, SessionSerializer],
})
export class AuthModule {}
