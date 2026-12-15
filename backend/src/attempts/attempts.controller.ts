import { Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { AuthUser, CurrentUser, Public, Roles } from '../common/decorators';
import { AttemptsService } from './attempts.service';
import { AttemptEventDto, SaveAnswerDto } from './dto';

const SESSION = 'x-attempt-session';

@Controller()
export class TimeController {
  /** NFR-03: clients sync their countdown to this. */
  @Public()
  @Get('time')
  time() {
    return { serverNow: new Date().toISOString() };
  }
}

@Controller()
@Roles('STUDENT')
export class AttemptsController {
  constructor(private attempts: AttemptsService) {}

  @Get('join/:code')
  join(@CurrentUser() me: AuthUser, @Param('code') code: string) {
    return this.attempts.joinInfo(code, me.id);
  }

  @Post('join/:code/start')
  @HttpCode(200)
  start(@CurrentUser() me: AuthUser, @Param('code') code: string) {
    return this.attempts.start(code, me.id);
  }

  @Get('attempts/:id')
  status(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.attempts.status(id, me.id);
  }

  @Post('attempts/:id/session')
  @HttpCode(200)
  session(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.attempts.openSession(id, me.id);
  }

  @Put('attempts/:id/answers/:eqId')
  save(
    @CurrentUser() me: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('eqId', ParseUUIDPipe) eqId: string,
    @Body() dto: SaveAnswerDto,
    @Headers(SESSION) session?: string,
  ) {
    return this.attempts.saveAnswer(id, eqId, me.id, dto, session);
  }

  @Post('attempts/:id/events')
  @HttpCode(200)
  event(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AttemptEventDto, @Headers(SESSION) session?: string) {
    return this.attempts.event(id, me.id, dto.type, session);
  }

  @Post('attempts/:id/submit')
  @HttpCode(200)
  submit(@CurrentUser() me: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Headers(SESSION) session?: string) {
    return this.attempts.submit(id, me.id, session);
  }
}
