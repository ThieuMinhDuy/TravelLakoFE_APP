import { useEffect, useState } from 'react';
import type { ApiError } from '@appTypes';

export function useCountdown(initialDeadline = 0) {
  const [deadline, setDeadline] = useState(initialDeadline);
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const active = seconds > 0;
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  function start(duration: number) {
    const time = Date.now();
    setNow(time);
    setDeadline(time + duration * 1000);
  }
  function retry(error: ApiError) {
    if (error.statusCode === 429 && error.retryAfter) start(error.retryAfter);
  }
  return { seconds, start, retry };
}

