import { HttpException, HttpStatus } from '@nestjs/common';

/** Business error: `code` is stable for clients, `message` is shown to users (Vietnamese). */
export class AppError extends HttpException {
  constructor(
    public readonly code: string,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly details?: unknown,
  ) {
    super({ statusCode: status, code, message, details }, status);
  }
}

export const Errors = {
  invalidCredentials: () => new AppError('INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng', 401),
  accountLocked: () => new AppError('ACCOUNT_LOCKED', 'Tài khoản đã bị khóa', 401),
  usernameTaken: () => new AppError('USERNAME_TAKEN', 'Tên đăng nhập đã được sử dụng', 409),
  forbidden: () => new AppError('FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này', 403),
  notFound: (what = 'Dữ liệu') => new AppError('NOT_FOUND', `${what} không tồn tại`, 404),
  validation: (errors: string[]) =>
    new AppError('VALIDATION_ERROR', errors[0] ?? 'Dữ liệu không hợp lệ', 400, { errors }),
};
