import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

export class OptionDto {
  @IsString() @MaxLength(2000) content: string;
  @IsBoolean() isCorrect: boolean;
}

export class QuestionDto {
  @IsIn(['SINGLE_CHOICE', 'TRUE_FALSE']) type: 'SINGLE_CHOICE' | 'TRUE_FALSE';
  @IsString() @MaxLength(5000) content: string;
  @IsOptional() @IsArray() @ArrayMaxSize(4) @ValidateNested({ each: true }) @Type(() => OptionDto) options?: OptionDto[];
  @IsOptional() @IsBoolean() correct?: boolean;
  @IsOptional() @IsString() subjectId?: string;
  @IsString() topicId: string;
  @IsOptional() @IsString() lessonId?: string | null;
  @IsString() levelId: string;
}
