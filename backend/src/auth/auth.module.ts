import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy, jwtSecret } from './jwt.strategy';

@Global()
@Module({
  imports: [PassportModule, JwtModule.register({ secret: jwtSecret(), signOptions: { expiresIn: '12h' } })],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
