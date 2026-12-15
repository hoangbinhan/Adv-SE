import { Global, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Namespace, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Socket namespace /attempts (exam-taking design):
 * - client connects with auth {token, attemptId, session}
 * - server pushes `time` every 15 s, `locked` on device takeover, `submitted`, `deadline-changed`.
 */
@WebSocketGateway({ namespace: '/attempts', cors: { origin: true, credentials: true } })
export class AttemptsGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
  private readonly log = new Logger('AttemptsGateway');
  private timer?: NodeJS.Timeout;
  @WebSocketServer() server: Namespace;

  constructor(private jwt: JwtService, private prisma: PrismaService) {}

  afterInit() {
    this.timer = setInterval(() => this.server?.emit('time', { now: new Date().toISOString() }), 15_000);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async handleConnection(client: Socket) {
    try {
      const { token, attemptId, session } = (client.handshake.auth ?? {}) as Record<string, string>;
      const payload = this.jwt.verify<{ sub: string }>(token);
      const attempt = await this.prisma.attempt.findUnique({ where: { id: attemptId } });
      if (!attempt || attempt.studentId !== payload.sub) throw new Error('not owner');
      if (attempt.activeSession !== session) {
        client.emit('locked', { reason: 'DEVICE_LOCKED' });
        client.disconnect(true);
        return;
      }
      await client.join(`attempt:${attemptId}`);
      client.emit('time', { now: new Date().toISOString() });
    } catch {
      client.emit('error', { code: 'UNAUTHORIZED' });
      client.disconnect(true);
    }
  }

  emitToAttempt(attemptId: string, event: string, data: unknown) {
    try {
      this.server?.to(`attempt:${attemptId}`).emit(event, data);
    } catch (e) {
      this.log.warn(`emit ${event} failed: ${(e as Error).message}`);
    }
  }
}

@Global()
@Module({ providers: [AttemptsGateway], exports: [AttemptsGateway] })
export class RealtimeModule {}
