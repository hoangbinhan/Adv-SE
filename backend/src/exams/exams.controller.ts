import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { ExamSettingsDto, RandomPickDto, SetQuestionsDto } from './dto';
import { ExamsService } from './exams.service';

@Controller('exams')
@Roles('TEACHER')
export class ExamsController {
  constructor(private exams: ExamsService) {}

  @Get()
  list(@CurrentUser() me: AuthUser, @Query('archived') archived?: string) {
    return this.exams.list(me.id, archived === 'true');
  }

  @Post()
  create(@CurrentUser() me: AuthUser, @Body() dto: ExamSettingsDto) {
    return this.exams.create(me.id, dto);
  }

  @Get(':id')
  detail(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.detail(id, me.id);
  }

  @Patch(':id')
  update(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ExamSettingsDto) {
    return this.exams.update(id, me.id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.remove(id, me.id);
  }

  @Put(':id/questions')
  setQuestions(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SetQuestionsDto) {
    return this.exams.setQuestions(id, me.id, dto);
  }

  @Get(':id/random-pool')
  randomPool(
    @CurrentUser() me: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('topicIds') topicIds?: string,
    @Query('lessonIds') lessonIds?: string,
    @Query('replace') replace?: string,
  ) {
    const list = (v?: string) => (v ? v.split(',').filter(Boolean) : undefined);
    return this.exams.randomPool(id, me.id, { topicIds: list(topicIds), lessonIds: list(lessonIds), replace: replace === 'true' });
  }

  @Post(':id/random')
  @HttpCode(200)
  random(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RandomPickDto) {
    return this.exams.random(id, me.id, dto);
  }

  @Post(':id/split-points')
  @HttpCode(200)
  split(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.splitEvenly(id, me.id);
  }

  @Get(':id/preview')
  preview(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.preview(id, me.id);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.publish(id, me.id);
  }

  @Get(':id/close-preview')
  closePreview(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.closePreview(id, me.id);
  }

  @Post(':id/close')
  @HttpCode(200)
  close(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.close(id, me.id);
  }

  @Post(':id/duplicate')
  duplicate(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.exams.duplicate(id, me.id);
  }

  @Post(':id/archive')
  @HttpCode(200)
  archive(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: { archived?: boolean }) {
    return this.exams.archive(id, me.id, body?.archived !== false);
  }
}
