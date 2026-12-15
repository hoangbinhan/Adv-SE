import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../common/decorators';
import { AppError, Errors } from '../common/errors';
import { PrismaService } from '../prisma/prisma.service';

export const jwtSecret = () => process.env.JWT_SECRET || 'dev-secret-change-me';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({ jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), ignoreExpiration: false, secretOrKey: jwtSecret() });
  }

  /** NFR-04: reload the user on every request so locks and role changes apply immediately. */
  async validate(payload: { sub: string }): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new AppError('UNAUTHORIZED', 'Bạn cần đăng nhập', 401);
    if (user.locked) throw Errors.accountLocked();
    return { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
  }
}
