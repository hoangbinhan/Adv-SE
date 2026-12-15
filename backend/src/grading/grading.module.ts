import { Module } from '@nestjs/common';
import { AutoSubmitScheduler, GradingService } from './grading.service';

@Module({ providers: [GradingService, AutoSubmitScheduler], exports: [GradingService] })
export class GradingModule {}
