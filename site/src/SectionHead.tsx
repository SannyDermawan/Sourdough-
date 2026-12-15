import type { ReactNode } from 'react';

/** Centered section title in the hero's style: a small mono kicker, a heavy upper-case heading and a short line. */
export function SectionHead({ kicker, title, children, as: Tag = 'h2' }: { kicker: string; title: ReactNode; children?: ReactNode; as?: 'h1' | 'h2' }) {
  return (
    <div className="mx-auto max-w-[720px] text-center">
      <p className="label text-oven">{kicker}</p>
      <Tag className="h2 mt-4">{title}</Tag>
      {children && <p className="mx-auto mt-5 max-w-[580px] text-lg leading-7 text-soft">{children}</p>}
    </div>
  );
}
