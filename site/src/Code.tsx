import { useMemo } from 'react';

const TOKEN =
  /(\/\/.*)|("(?:\\.|[^"\\])*"|`[^`]*`)|\b(package|import|func|type|struct|var|const|return|if|else|for|range|switch|case|default|nil|true|false|panic|string|int|int64|bool|byte|any|error|address|realm)\b|\b(\d+)\b/g;

/** Splits a line of Gno into colored tokens. */
function highlight(line: string) {
  const parts = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    const kind = match[1] ? 'c' : match[2] ? 's' : match[3] ? 'k' : 'n';
    parts.push(line.slice(last, match.index), <span key={match.index} className={kind}>{match[0]}</span>);
    last = match.index + match[0].length;
  }
  parts.push(line.slice(last));
  return parts;
}

type Props = { text: string; firstLine?: number; activeLine?: number; label: string; className?: string };

export function Code({ text, firstLine = 1, activeLine, label, className = '' }: Props) {
  const lines = useMemo(() => text.replace(/\n$/, '').replaceAll('\t', '  ').split('\n').map(highlight), [text]);
  return (
    <pre tabIndex={0} aria-label={label} className={`code overflow-auto py-4 font-mono text-[13px] leading-5 md:text-sm md:leading-5 ${className}`}>
      <code className="grid min-w-max">
        {lines.map((line, index) => {
          const number = firstLine + index;
          return (
            <span
              key={number}
              data-active={number === activeLine || undefined}
              className="min-h-5 border-l-2 border-transparent pr-6 transition-colors duration-200 data-active:border-oven data-active:bg-oven/15"
            >
              <span aria-hidden className="mr-4 inline-block w-9 text-right text-muted select-none">{number}</span>
              {line}
            </span>
          );
        })}
      </code>
    </pre>
  );
}
