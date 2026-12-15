import { api, ApiError } from '@/api/client';

export interface PendingAnswer {
  optionId?: string | null;
  flagged?: boolean;
}

export type QueueFailure = 'DEVICE_LOCKED' | 'ATTEMPT_CLOSED' | 'ANSWER_TOO_LATE';

/**
 * FR-19/NFR-02: every change is kept in localStorage first, then sent.
 * If the network drops, the queue retries until the server confirms, so a reload loses nothing.
 */
export class AnswerQueue {
  private pending: Record<string, PendingAnswer>;
  private flushing = false;
  private timer?: ReturnType<typeof setTimeout>;
  private key: string;

  constructor(
    private attemptId: string,
    private session: string,
    private on: { online: (ok: boolean) => void; failure: (f: QueueFailure) => void; change: (size: number) => void },
  ) {
    this.key = `exam.queue.${attemptId}`;
    try {
      this.pending = JSON.parse(localStorage.getItem(this.key) ?? '{}');
    } catch {
      this.pending = {};
    }
  }

  snapshot() {
    return { ...this.pending };
  }

  size() {
    return Object.keys(this.pending).length;
  }

  push(examQuestionId: string, change: PendingAnswer) {
    this.pending[examQuestionId] = { ...this.pending[examQuestionId], ...change };
    this.persist();
    void this.flush();
  }

  private persist() {
    localStorage.setItem(this.key, JSON.stringify(this.pending));
    this.on.change(this.size());
  }

  clear() {
    this.pending = {};
    localStorage.removeItem(this.key);
    if (this.timer) clearTimeout(this.timer);
    this.on.change(0);
  }

  stop() {
    if (this.timer) clearTimeout(this.timer);
  }

  /** Sends everything; resolves true when the queue is empty. */
  async flush(): Promise<boolean> {
    if (this.flushing) {
      await new Promise((r) => setTimeout(r, 200));
      return this.flush();
    }
    this.flushing = true;
    try {
      for (const [eqId, change] of Object.entries(this.pending)) {
        try {
          await api(`/attempts/${this.attemptId}/answers/${eqId}`, {
            method: 'PUT',
            body: change,
            headers: { 'X-Attempt-Session': this.session },
          });
          // drop it only if nothing newer was queued while it was in flight
          if (JSON.stringify(this.pending[eqId]) === JSON.stringify(change)) delete this.pending[eqId];
          this.on.online(true);
        } catch (e) {
          if (e instanceof ApiError && e.status === 0) {
            this.on.online(false);
            this.retryLater();
            return false;
          }
          const code = e instanceof ApiError ? e.code : '';
          if (code === 'DEVICE_LOCKED' || code === 'ATTEMPT_CLOSED' || code === 'ANSWER_TOO_LATE') {
            this.on.failure(code);
            if (code !== 'DEVICE_LOCKED') delete this.pending[eqId];
            if (code !== 'ANSWER_TOO_LATE') return false;
          } else {
            // anything else (e.g. 5xx): try again shortly
            this.retryLater();
            return false;
          }
        } finally {
          this.persist();
        }
      }
      return this.size() === 0;
    } finally {
      this.flushing = false;
    }
  }

  private retryLater() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 3000);
  }
}
