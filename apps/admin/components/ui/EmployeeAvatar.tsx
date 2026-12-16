'use client';

/**
 * A person's profile photo (synced from Slack into employees.avatar_url), or
 * their initials when there's no photo or it fails to load — Slack retires
 * old image URLs after someone changes their picture, until the next sync.
 *
 * Decorative: always rendered next to the person's name, so no alt text.
 */

import { useState } from 'react';

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

const DEFAULT_FALLBACK =
  'bg-gradient-to-br from-[#12E5FE] via-[#6C92FF] to-[#C640FF] font-semibold text-white';

export default function EmployeeAvatar({
  name,
  src,
  className = 'h-9 w-9 text-xs',
  fallbackClassName = DEFAULT_FALLBACK,
  initials,
}: {
  name: string;
  src?: string | null;
  /** Size (and text size for the initials). */
  className?: string;
  /** Look of the initials bubble. */
  fallbackClassName?: string;
  /** Override the initials, e.g. one letter of an email. */
  initials?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && src !== failedSrc) {
    return (
      // A small Slack-hosted image; next/image would need every Slack CDN
      // host allow-listed and would re-serve it through our server for no gain.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=''
        loading='lazy'
        referrerPolicy='no-referrer'
        onError={() => setFailedSrc(src)}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden='true'
      className={`grid shrink-0 place-items-center rounded-full ${fallbackClassName} ${className}`}
    >
      {initials ?? initialsOf(name)}
    </span>
  );
}
