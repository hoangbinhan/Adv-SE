import { Module } from '@nestjs/common';
import { GradingModule } from '../grading/grading.module';
import { AdminUsersController, ProfileController } from './users.controller';
import { UsersService } from './users.service';

@Module({ imports: [GradingModule], controllers: [AdminUsersController, ProfileController], providers: [UsersService] })
export class UsersModule {}
