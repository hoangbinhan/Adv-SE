import { Module } from '@nestjs/common';
import { QuestionBankController } from './question-bank.controller';
import { QuestionBankService } from './question-bank.service';
import { QuestionImportService } from './question-import.service';
import { QuestionRepository } from './question.repository';

@Module({
  controllers: [QuestionBankController],
  providers: [QuestionRepository, QuestionBankService, QuestionImportService],
  exports: [QuestionRepository, QuestionBankService],
})
export class QuestionBankModule {}
