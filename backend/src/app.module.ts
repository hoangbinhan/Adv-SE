import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { AttemptsModule } from './attempts/attempts.module';
import { AuthModule } from './auth/auth.module';
import { ClassesModule } from './classes/classes.module';
import { AllExceptionsFilter } from './common/http-exception.filter';
import { JwtAuthGuard, RolesGuard } from './common/guards';
import { ExamsModule } from './exams/exams.module';
import { GradingModule } from './grading/grading.module';
import { Neo4jModule } from './neo4j/neo4j.service';
import { PrismaModule } from './prisma/prisma.service';
import { QuestionBankModule } from './question-bank/question-bank.module';
import { RealtimeModule } from './realtime/attempts.gateway';
import { ResultsModule } from './results/results.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    Neo4jModule,
    AuthModule,
    RealtimeModule,
    GradingModule,
    UsersModule,
    QuestionBankModule,
    ExamsModule,
    AttemptsModule,
    ResultsModule,
    ClassesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: false }) },
  ],
})
export class AppModule {}
