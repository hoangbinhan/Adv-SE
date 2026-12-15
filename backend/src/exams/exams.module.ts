import { Module } from '@nestjs/common';
import { GradingModule } from '../grading/grading.module';
import { QuestionBankModule } from '../question-bank/question-bank.module';
import { ExamsController } from './exams.controller';
import { ExamsService } from './exams.service';

@Module({ imports: [QuestionBankModule, GradingModule], controllers: [ExamsController], providers: [ExamsService], exports: [ExamsService] })
export class ExamsModule {}
