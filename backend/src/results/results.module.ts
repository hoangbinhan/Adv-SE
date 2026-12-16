import { Module } from '@nestjs/common';
import { ExamsModule } from '../exams/exams.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { ResultsController } from './results.controller';
import { ResultsService } from './results.service';

@Module({ imports: [ExamsModule], controllers: [ResultsController, DashboardController], providers: [ResultsService, DashboardService] })
export class ResultsModule {}
