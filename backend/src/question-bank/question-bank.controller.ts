import {
  Body, Controller, Delete, Get, Header, HttpCode, Param, Post, Put, Query, StreamableFile, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { QuestionDto } from './dto';
import { QuestionBankService } from './question-bank.service';
import { QuestionImportService } from './question-import.service';

@Controller()
@Roles('TEACHER')
export class QuestionBankController {
  constructor(private bank: QuestionBankService, private importer: QuestionImportService) {}

  @Get('curriculum')
  curriculum() {
    return this.bank.curriculum();
  }

  @Get('questions')
  search(
    @CurrentUser() me: AuthUser,
    @Query() q: { q?: string; subjectId?: string; topicId?: string; lessonId?: string; levelId?: string; scope?: string; page?: string },
  ) {
    const scope = q.scope === 'mine' || q.scope === 'shared' ? q.scope : 'all';
    return this.bank.search(
      { q: q.q, subjectId: q.subjectId, topicId: q.topicId, lessonId: q.lessonId, levelId: q.levelId, scope, ownerId: me.id },
      Number(q.page) || 1,
    );
  }

  @Get('questions/import/template')
  @Header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @Header('Content-Disposition', 'attachment; filename="mau-nhap-cau-hoi.xlsx"')
  async template() {
    return new StreamableFile(await this.importer.template());
  }

  @Post('questions/import')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  import(@CurrentUser() me: AuthUser, @UploadedFile() file?: { buffer: Buffer }) {
    return this.importer.import(file?.buffer, me.id);
  }

  @Get('questions/:id')
  get(@CurrentUser() me: AuthUser, @Param('id') id: string) {
    return this.bank.get(id, me.id);
  }

  @Post('questions')
  create(@CurrentUser() me: AuthUser, @Body() dto: QuestionDto) {
    return this.bank.create(dto, me.id);
  }

  @Put('questions/:id')
  update(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() dto: QuestionDto) {
    return this.bank.update(id, dto, me.id);
  }

  @Delete('questions/:id')
  remove(@CurrentUser() me: AuthUser, @Param('id') id: string) {
    return this.bank.remove(id, me.id);
  }

  @Post('questions/:id/clone')
  clone(@CurrentUser() me: AuthUser, @Param('id') id: string) {
    return this.bank.clone(id, me.id);
  }
}
