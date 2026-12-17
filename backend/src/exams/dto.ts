import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDate, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, MaxLength, Min,
  ValidateNested,
} from 'class-validator';

export class ExamSettingsDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string;
  @IsOptional() @IsIn(['EXAM', 'QUIZ']) type?: 'EXAM' | 'QUIZ';
  @IsOptional() @IsInt() durationMinutes?: number;
  @IsOptional() @Type(() => Date) @IsDate() openAt?: Date | null;
  @IsOptional() @Type(() => Date) @IsDate() closeAt?: Date | null;
  @IsOptional() @IsInt() maxAttempts?: number | null; // null = không giới hạn (bài tập)
  @IsOptional() @IsIn(['HIGHEST', 'LATEST', 'AVERAGE']) scoringMethod?: 'HIGHEST' | 'LATEST' | 'AVERAGE';
  @IsOptional() @IsNumber() roundingStep?: number;
  @IsOptional() @IsBoolean() shuffleQuestions?: boolean;
  @IsOptional() @IsBoolean() shuffleOptions?: boolean;
  @IsOptional() @IsBoolean() showAnswers?: boolean;
  @IsOptional() @IsBoolean() showScoreImmediately?: boolean;
  @IsOptional() @IsBoolean() antiCheat?: boolean;
  @IsOptional() @IsIn(['AUTO_SUBMIT', 'LOG_ONLY']) antiCheatAction?: 'AUTO_SUBMIT' | 'LOG_ONLY';
}

export class ExamQuestionItemDto {
  @IsString() questionId: string;
  @IsNumber() @Min(0) points: number;
}

export class SetQuestionsDto {
  @IsArray() @ArrayMaxSize(200) @ValidateNested({ each: true }) @Type(() => ExamQuestionItemDto) items: ExamQuestionItemDto[];
}

export class RandomPickDto {
  @IsObject() counts: Record<string, number>;
  @IsOptional() @IsArray() @IsString({ each: true }) topicIds?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) lessonIds?: string[];
  @IsOptional() @IsBoolean() replace?: boolean;
}
