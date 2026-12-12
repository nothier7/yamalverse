'use client';

import Image from 'next/image';
import { useState } from 'react';
import { getTeamCrest, getTeamInitials } from './teamCrests';

export default function TeamCrest({ team, size = 16, className = '' }: {
  team: string | null;
  size?: number;
  className?: string;
}) {
  const src = getTeamCrest(team);
  const [failed, setFailed] = useState<string | null>(null);

  if (!src || failed === src) {
    return (
      <span aria-hidden="true" style={{ width: size, height: size }}
        className={`inline-grid shrink-0 place-items-center text-[10px] font-semibold text-slate-300 ${className}`}>
        {getTeamInitials(team)}
      </span>
    );
  }

  return (
    <Image src={src} alt="" width={size} height={size} unoptimized
      onError={() => setFailed(src)}
      className={`aspect-square shrink-0 object-contain drop-shadow-[0_0_1px_#ffffff60] ${className}`} />
  );
}
