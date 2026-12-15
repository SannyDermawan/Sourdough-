import { useEffect, useRef, useState } from 'react';
import { CheckIcon, CopyIcon } from './icons';

const LABEL = { idle: 'Copy', copied: 'Copied', failed: 'Selected' };

/** A command with a copy button whose size never changes. */
export function CopyCommand({ command, className = '', wrap = false }: { command: string; className?: string; wrap?: boolean }) {
  const [state, setState] = useState<keyof typeof LABEL>('idle');
  const text = useRef<HTMLElement>(null);

  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setState('copied');
    } catch {
      // No clipboard access: select the text so the visitor can copy it.
      window.getSelection()?.selectAllChildren(text.current!);
      setState('failed');
    }
  }

  return (
    <div className={`flex min-w-0 rounded-2xl border border-line-strong bg-panel pl-4 ${wrap ? 'items-start py-1' : 'h-12 items-center'} ${className}`}>
      <code
        ref={text}
        tabIndex={0}
        aria-label="Copy command"
        className={`min-w-0 flex-1 font-mono text-[13px] ${wrap ? 'py-2.5 leading-5 [overflow-wrap:anywhere]' : 'overflow-x-auto whitespace-nowrap [scrollbar-width:none]'}`}
      >
        {command}
      </code>
      <button onClick={copy} className="flex h-11 w-24 flex-none items-center justify-center gap-2 rounded-2xl text-sm font-medium text-soft hover:text-ink">
        {state === 'copied' ? <CheckIcon className="text-good" /> : <CopyIcon />}
        <span aria-live="polite">{LABEL[state]}</span>
      </button>
    </div>
  );
}
