'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// The next-fixture clock moves on at kickoff. New visitors arriving
// afterwards still need to see the report when its appearance is verified.
export default function FollowReport({ kickoff, verified }: { kickoff: string; verified: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const deadline = Date.parse(kickoff) + 86400000;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      clearTimeout(timer);
      if (document.hidden) return;
      const remaining = deadline - Date.now();
      timer = setTimeout(() => {
        router.refresh();
        if (Date.now() < deadline) schedule();
      }, verified ? remaining : Math.min(300000, remaining));
    }
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [kickoff, verified, router]);
  return null;
}
