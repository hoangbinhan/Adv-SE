import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Response } from 'express';

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Dữ liệu không hợp lệ',
  401: 'Bạn cần đăng nhập',
  403: 'Bạn không có quyền thực hiện thao tác này',
  404: 'Không tìm thấy',
  409: 'Dữ liệu bị xung đột',
  413: 'Tệp quá lớn',
  500: 'Lỗi máy chủ, vui lòng thử lại',
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (!res || typeof res.status !== 'function') return; // websocket context
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse() as any;
      if (body && typeof body === 'object' && body.code) return res.status(status).json(body);
      const raw = typeof body === 'object' ? body.message : body;
      const details = Array.isArray(raw) ? { errors: raw } : undefined;
      return res.status(status).json({
        statusCode: status,
        code: status === 400 && details ? 'VALIDATION_ERROR' : `HTTP_${status}`,
        message: status === 400 && details ? 'Dữ liệu không hợp lệ: ' + raw.join('; ') : DEFAULT_MESSAGES[status] ?? String(raw),
        details,
      });
    }
    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    return res.status(500).json({ statusCode: 500, code: 'INTERNAL', message: DEFAULT_MESSAGES[500] });
  }
}
