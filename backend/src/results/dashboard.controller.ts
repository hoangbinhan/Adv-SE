import { Controller, Get } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../common/decorators';
import { DashboardService } from './dashboard.service';

@Controller('teacher')
export class DashboardController {
  constructor(private dashboard: DashboardService) {}

  @Get('dashboard')
  @Roles('TEACHER')
  get(@CurrentUser() me: AuthUser) {
    return this.dashboard.forTeacher(me.id);
  }
}
