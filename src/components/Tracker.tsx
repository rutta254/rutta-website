'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

function send(type: 'view' | 'ping', path: string) {
  if (!path) return;
  fetch('/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, path }),
    keepalive: true,
  }).catch(() => {});
}

export default function Tracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    send('view', pathname);
  }, [pathname]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        send('ping', window.location.pathname);
      }
    }, 2 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  return null;
}
