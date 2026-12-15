import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { CreateUserDto, UpdateProfileDto, UpdateUserDto } from './dto/users.dto';
import { UsersService } from './users.service';

@Controller('admin/users')
@Roles('ADMIN')
export class AdminUsersController {
  constructor(private users: UsersService) {}

  @Get()
  list(@Query('q') q?: string, @Query('role') role?: Role) {
    return this.users.list(q, role && ['ADMIN', 'TEACHER', 'STUDENT'].includes(role) ? role : undefined);
  }

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Patch(':id')
  update(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(me.id, id, dto);
  }
}

@Controller('me')
export class ProfileController {
  constructor(private users: UsersService) {}

  @Patch()
  update(@CurrentUser() me: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(me.id, dto);
  }
}
