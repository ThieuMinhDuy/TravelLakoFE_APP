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

export function useOtpTimers(sentAt?: number) {
  const [known, setKnown] = useState(sentAt !== undefined);
  const expiry = useCountdown(sentAt === undefined ? 0 : sentAt + 300000);
  const resend = useCountdown(sentAt === undefined ? 0 : sentAt + 60000);
  const verify = useCountdown();
  function onSent() {
    setKnown(true);
    expiry.start(300);
    resend.start(60);
  }
  function onVerifyError(error: ApiError) {
    verify.retry(error);
    if (
      error.code === 'OTP_EXPIRED' ||
      error.code === 'OTP_ATTEMPTS_EXCEEDED'
    ) {
      setKnown(true);
      expiry.start(0);
    }
  }
  const seconds = expiry.seconds;
  const label = !known
    ? 'Nhập mã còn hiệu lực hoặc yêu cầu mã mới.'
    : seconds === 0
    ? 'Vui lòng yêu cầu mã mới.'
    : 'Mã hết hạn sau ' +
      Math.floor(seconds / 60) +
      ':' +
      String(seconds % 60).padStart(2, '0');
  return {
    label,
    expired: known && seconds === 0,
    cooldown: resend.seconds,
    retryAfter: verify.seconds,
    onSent,
    onVerifyError,
    onResendError: resend.retry,
  };
}
