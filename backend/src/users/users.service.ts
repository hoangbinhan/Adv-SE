import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthService, hashPassword, publicUser } from '../auth/auth.service';
import { AppError, Errors } from '../common/errors';
import { GradingService } from '../grading/grading.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateProfileDto, UpdateUserDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService, private auth: AuthService, private grading: GradingService) {}

  async list(q?: string, role?: Role) {
    const where: Prisma.UserWhereInput = {};
    if (role) where.role = role;
    if (q) where.OR = [{ username: { contains: q, mode: 'insensitive' } }, { fullName: { contains: q, mode: 'insensitive' } }];
    const users = await this.prisma.user.findMany({ where, orderBy: [{ role: 'asc' }, { username: 'asc' }], take: 500 });
    return users.map(publicUser);
  }

  /** FR-03: admin creates teacher accounts (or other admins). */
  async create(dto: CreateUserDto) {
    return publicUser(await this.auth.createUser({ ...dto, role: dto.role ?? 'TEACHER' }));
  }

  async update(actorId: string, id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw Errors.notFound('Tài khoản');
    if (id === actorId && (dto.locked === true || (dto.role && dto.role !== 'ADMIN')))
      throw new AppError('LAST_ADMIN', 'Không thể khóa hoặc hạ quyền ADMIN của chính bạn');
    const data: Prisma.UserUpdateInput = {};
    if (dto.locked !== undefined) data.locked = dto.locked;
    if (dto.role) data.role = dto.role;
    if (dto.fullName) data.fullName = dto.fullName.trim();
    if (dto.password) data.passwordHash = await hashPassword(dto.password);
    const updated = await this.prisma.user.update({ where: { id }, data });
    // BR-27: a locked student's attempts in progress are submitted right away.
    if (dto.locked === true && !user.locked) await this.grading.autoSubmitForUser(id);
    return publicUser(updated);
  }

  /** FR-04 */
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const data: Prisma.UserUpdateInput = {};
    if (dto.fullName) data.fullName = dto.fullName.trim();
    if (dto.newPassword) {
      if (!dto.currentPassword || !(await bcrypt.compare(dto.currentPassword, user.passwordHash)))
        throw new AppError('WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng');
      data.passwordHash = await hashPassword(dto.newPassword);
    }
    return publicUser(await this.prisma.user.update({ where: { id: userId }, data }));
  }
}
