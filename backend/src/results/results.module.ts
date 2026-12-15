import { Module } from '@nestjs/common';
import { ExamsModule } from '../exams/exams.module';
import { ResultsController } from './results.controller';
import { ResultsService } from './results.service';

@Module({ imports: [ExamsModule], controllers: [ResultsController], providers: [ResultsService] })
export class ResultsModule {}
