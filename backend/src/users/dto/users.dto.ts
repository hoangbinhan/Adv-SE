import { Role } from '@prisma/client';
import { IsBoolean, IsEnum, IsIn, IsOptional, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';
import { USERNAME_MESSAGE, USERNAME_RULE } from '../../auth/dto/auth.dto';

export class CreateUserDto {
  @IsString() @Matches(USERNAME_RULE, { message: USERNAME_MESSAGE }) username: string;
  @IsString() @Length(1, 100) fullName: string;
  @IsString() @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' }) password: string;
  @IsOptional() @IsIn(['TEACHER', 'ADMIN', 'STUDENT']) role?: Role;
}

export class UpdateUserDto {
  @IsOptional() @IsBoolean() locked?: boolean;
  @IsOptional() @IsEnum(Role) role?: Role;
  @IsOptional() @IsString() @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' }) password?: string;
  @IsOptional() @IsString() @Length(1, 100) fullName?: string;
}

export class UpdateProfileDto {
  @IsOptional() @IsString() @Length(1, 100) fullName?: string;
  @IsOptional() @IsString() @MaxLength(128) currentPassword?: string;
  @IsOptional() @IsString() @MinLength(6, { message: 'Mật khẩu mới phải có ít nhất 6 ký tự' }) newPassword?: string;
}
