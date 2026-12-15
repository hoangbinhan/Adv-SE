import { IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString() @MaxLength(64) username: string;
  @IsString() @MaxLength(128) password: string;
}

export const USERNAME_RULE = /^[A-Za-z0-9_.]{3,32}$/;
export const USERNAME_MESSAGE = 'Tên đăng nhập gồm 3–32 ký tự chữ, số, dấu chấm hoặc gạch dưới';

export class RegisterDto {
  @IsString() @Matches(USERNAME_RULE, { message: USERNAME_MESSAGE }) username: string;
  @IsString() @Length(1, 100, { message: 'Họ tên không được để trống' }) fullName: string;
  @IsString() @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' }) @MaxLength(128) password: string;
}
