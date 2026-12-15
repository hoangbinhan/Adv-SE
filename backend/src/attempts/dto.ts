import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class SaveAnswerDto {
  @IsOptional() @IsString() @MaxLength(200) optionId?: string | null;
  @IsOptional() @IsBoolean() flagged?: boolean;
}

export class AttemptEventDto {
  @IsIn(['BLUR', 'COPY']) type: 'BLUR' | 'COPY';
}
