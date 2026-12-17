import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Res, StreamableFile } from '@nestjs/common';
import type { Response } from 'express';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { ResultsService } from './results.service';

@Controller()
export class ResultsController {
  constructor(private results: ResultsService) {}

  @Get('me/attempts')
  @Roles('STUDENT')
  mine(@CurrentUser() me: AuthUser) {
    return this.results.myAttempts(me.id);
  }

  @Get('attempts/:id/result')
  @Roles('STUDENT')
  result(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.results.attemptResult(id, me.id);
  }

  @Post('exams/:id/publish-results')
  @Roles('TEACHER')
  @HttpCode(200)
  publish(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.results.publishResults(id, me.id);
  }

  @Get('exams/:id/stats')
  @Roles('TEACHER')
  stats(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.results.stats(id, me.id);
  }

  @Get('exams/:id/attempts')
  @Roles('TEACHER')
  attempts(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.results.attemptsList(id, me.id);
  }

  @Get('exams/:id/attempts/:attemptId')
  @Roles('TEACHER')
  attempt(
    @CurrentUser() me: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
  ) {
    return this.results.attemptDetail(id, attemptId, me.id);
  }

  /** FR-39: file báo cáo điểm. `/export` is kept as an alias of the old score sheet route. */
  @Get(['exams/:id/reports/scores', 'exams/:id/export'])
  @Roles('TEACHER')
  async scoreReport(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response) {
    return ResultsController.xlsx(res, await this.results.scoreReport(id, me.id));
  }

  /** FR-39: file thống kê điểm. */
  @Get('exams/:id/reports/stats')
  @Roles('TEACHER')
  async statsReport(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response) {
    return ResultsController.xlsx(res, await this.results.statsReport(id, me.id));
  }

  private static xlsx(res: Response, { filename, buffer }: { filename: string; buffer: Buffer }) {
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    return new StreamableFile(buffer);
  }
}
