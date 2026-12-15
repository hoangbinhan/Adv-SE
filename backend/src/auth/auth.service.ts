import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { Errors } from '../common/errors';
import { PrismaService } from '../prisma/prisma.service';

export const publicUser = (u: User) => ({
  id: u.id, username: u.username, fullName: u.fullName, role: u.role, locked: u.locked, createdAt: u.createdAt,
});

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  sign(user: User) {
    return this.jwt.sign({ sub: user.id, role: user.role });
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username: username.trim().toLowerCase() } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw Errors.invalidCredentials();
    if (user.locked) throw Errors.accountLocked(); // BR-30
    return { accessToken: this.sign(user), user: publicUser(user) };
  }

  async createUser(data: { username: string; fullName: string; password: string; role: Role }) {
    try {
      return await this.prisma.user.create({
        data: {
          username: data.username.trim().toLowerCase(),
          fullName: data.fullName.trim(),
          role: data.role,
          passwordHash: await hashPassword(data.password),
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw Errors.usernameTaken(); // BR-30
      throw e;
    }
  }

  /** FR-02: students register themselves. */
  async register(data: { username: string; fullName: string; password: string }) {
    const user = await this.createUser({ ...data, role: 'STUDENT' });
    return { accessToken: this.sign(user), user: publicUser(user) };
  }
}
