import { useEffect, useState } from 'react';

/** NFR-03: the countdown follows the server's clock, not the device's. */
export class ServerClock {
  private offset = 0;
  sync(serverNow: string | Date, sentAt?: number) {
    const now = Date.now();
    // half the round trip is the best guess for the travel time
    const travel = sentAt ? (now - sentAt) / 2 : 0;
    this.offset = new Date(serverNow).getTime() + travel - now;
  }
  now() {
    return Date.now() + this.offset;
  }
}

export function useNow(clock: ServerClock, everyMs = 500) {
  const [now, setNow] = useState(() => clock.now());
  useEffect(() => {
    const t = setInterval(() => setNow(clock.now()), everyMs);
    return () => clearInterval(t);
  }, [clock, everyMs]);
  return now;
}
