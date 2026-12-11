import { useEffect, useState } from 'react';

/** Milliseconds left until `untilIso`, ticking every second (null when there is no deadline). */
export default function useCountdown(untilIso) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!untilIso) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [untilIso]);
  if (!untilIso) return null;
  return Math.max(0, new Date(untilIso).getTime() - now);
}

/** 754000 -> "12:34" */
export function formatCountdown(ms) {
  const safe = Math.max(0, ms || 0);
  const mm = String(Math.floor(safe / 60000)).padStart(2, '0');
  const ss = String(Math.floor((safe % 60000) / 1000)).padStart(2, '0');
  return `${mm}:${ss}`;
}
