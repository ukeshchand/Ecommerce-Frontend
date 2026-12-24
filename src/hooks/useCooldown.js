import { useEffect, useState } from 'react';

/**
 * After a 429, counts down the seconds before another attempt is allowed.
 * Uses the server's Retry-After when the browser can read it, otherwise `fallbackSeconds`.
 * Returns 0 when no cooldown is active.
 */
export function useCooldown(error, fallbackSeconds = 60) {
  const [left, setLeft] = useState(0);
  const limited = error?.status === 429;

  useEffect(() => {
    if (!limited) return undefined;
    const end = Date.now() + (error.retryAfter || fallbackSeconds) * 1000;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) clearInterval(interval);
    };
    const interval = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => { clearInterval(interval); clearTimeout(first); };
  }, [error, limited, fallbackSeconds]);

  return limited ? left : 0;
}

export const formatCooldown = (seconds) => (seconds >= 60 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : `${seconds}s`);
