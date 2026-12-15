import { Module } from '@nestjs/common';
import { ExamsModule } from '../exams/exams.module';
import { GradingModule } from '../grading/grading.module';
import { AttemptsController, TimeController } from './attempts.controller';
import { AttemptsService } from './attempts.service';

@Module({ imports: [ExamsModule, GradingModule], controllers: [TimeController, AttemptsController], providers: [AttemptsService] })
export class AttemptsModule {}
