import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { ClassesService } from './classes.service';
import { AddMembersDto, ClassDto } from './dto';

@Controller('teacher')
@Roles('TEACHER')
export class ClassesController {
  constructor(private classes: ClassesService) {}

  @Get('classes')
  list(@CurrentUser() me: AuthUser) {
    return this.classes.list(me.id);
  }

  @Post('classes')
  create(@CurrentUser() me: AuthUser, @Body() dto: ClassDto) {
    return this.classes.create(me.id, dto);
  }

  @Patch('classes/:id')
  update(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ClassDto) {
    return this.classes.update(id, me.id, dto);
  }

  @Delete('classes/:id')
  remove(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.classes.remove(id, me.id);
  }

  @Post('classes/:id/members')
  @HttpCode(200)
  addMembers(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddMembersDto) {
    return this.classes.addMembers(id, me.id, dto);
  }

  @Delete('classes/:id/members/:studentId')
  removeMember(
    @CurrentUser() me: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
  ) {
    return this.classes.removeMember(id, me.id, studentId);
  }

  @Get('students')
  students(@CurrentUser() me: AuthUser, @Query('classId') classId?: string) {
    return this.classes.students(me.id, classId || undefined);
  }

  @Get('students/:id')
  student(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.classes.student(me.id, id);
  }
}
