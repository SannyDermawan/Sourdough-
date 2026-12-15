import type { ReactNode, SVGProps } from 'react';

const icon = (paths: ReactNode) =>
  function Icon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
        {paths}
      </svg>
    );
  };

export const CopyIcon = icon(<><rect x="5.5" y="5.5" width="8" height="8" rx="2" /><path d="M10.5 5.5v-1a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1" /></>);
export const CheckIcon = icon(<path d="m3 8.5 3.2 3.2L13 4.8" />);
export const DesktopIcon = icon(<><rect x="1.75" y="2.75" width="12.5" height="8.5" rx="1.5" /><path d="M6 14h4" /></>);
export const TabletIcon = icon(<rect x="3.25" y="1.75" width="9.5" height="12.5" rx="1.5" />);
export const PhoneIcon = icon(<rect x="4.75" y="1.75" width="6.5" height="12.5" rx="1.5" />);
export const ReloadIcon = icon(<><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" /><path d="M13.500 2v3h-3" /></>);

/** The Sourdough loaf. Takes its color from the text color, so it follows the accent. */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden {...props}>
      <path fill="currentColor" d="M7 28V15C4 14 3 12 3 10c0-4 5-7 13-7s13 3 13 7c0 2-1 4-4 5v13z" />
    </svg>
  );
}
