import React from 'react';
import { Check } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  onToggleTask?: (lineIndex: number) => void;
  emptyText?: string;
}

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: `code`, **bold**, ~~strike~~, *italic*, [label](url)
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="font-mono text-[0.88em] px-1.5 py-0.5 rounded bg-paper-soft dark:bg-night-soft text-ink dark:text-parchment border border-paper-border dark:border-night-border"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-ink dark:text-parchment">
          {renderInline(token.slice(2, -2), key)}
        </strong>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(
        <del key={key} className="opacity-65 line-through">
          {renderInline(token.slice(2, -2), key)}
        </del>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(token.slice(1, -1), key)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const label = match[2];
      const href = match[3];
      if (isSafeUrl(href)) {
        nodes.push(
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-pine dark:text-sage underline underline-offset-4 decoration-pine/40 dark:decoration-sage/40 hover:decoration-pine dark:hover:decoration-sage transition-colors"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(label);
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  onToggleTask,
  emptyText,
}) => {
  if (!content.trim()) {
    return emptyText ? (
      <p className="text-sm text-ink-muted dark:text-parchment-muted italic">
        {emptyText}
      </p>
    ) : null;
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const start = i;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre
          key={`code-${start}`}
          className="my-5 overflow-x-auto rounded-xl bg-paper-soft dark:bg-night-soft border border-paper-border dark:border-night-border p-4 font-mono text-[13px] leading-relaxed text-ink dark:text-parchment"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      blocks.push(
        <hr
          key={`hr-${i}`}
          className="my-7 border-0 border-t border-paper-border dark:border-night-border"
        />
      );
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      if (level === 1) {
        blocks.push(
          <h2
            key={`h1-${i}`}
            className="font-serif text-2xl font-semibold tracking-tight text-ink dark:text-parchment mt-7 mb-3"
          >
            {renderInline(text, `h1-${i}`)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={`h2-${i}`}
            className="font-serif text-xl font-semibold tracking-tight text-ink dark:text-parchment mt-6 mb-2.5"
          >
            {renderInline(text, `h2-${i}`)}
          </h3>
        );
      } else {
        blocks.push(
          <h4
            key={`h3-${i}`}
            className="font-serif text-lg font-medium text-ink dark:text-parchment mt-5 mb-2"
          >
            {renderInline(text, `h3-${i}`)}
          </h4>
        );
      }
      i++;
      continue;
    }

    // Blockquote (styled with warm inset surface + hairline border, no thick left bar)
    if (line.trim().startsWith('>')) {
      const start = i;
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${start}`}
          className="my-6 rounded-xl bg-paper-soft/75 dark:bg-night-soft/80 border border-paper-border dark:border-night-border px-5 py-4 font-serif italic text-[16px] leading-relaxed text-ink/90 dark:text-parchment/90"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className={idx > 0 ? 'mt-2' : undefined}>
              {renderInline(ql, `bq-${start}-${idx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Task list (- [ ] or - [x])
    if (/^\s*[-*]\s+\[([ xX])\]\s+/.test(line)) {
      const start = i;
      const items: { checked: boolean; text: string; lineIndex: number }[] = [];
      while (i < lines.length && /^\s*[-*]\s+\[([ xX])\]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
        if (m) {
          items.push({
            checked: m[1].toLowerCase() === 'x',
            text: m[2],
            lineIndex: i,
          });
        }
        i++;
      }
      blocks.push(
        <ul key={`task-${start}`} className="my-4 space-y-2.5">
          {items.map((item) => (
            <li key={item.lineIndex} className="flex items-start gap-3">
              <button
                type="button"
                disabled={!onToggleTask}
                onClick={() => onToggleTask?.(item.lineIndex)}
                aria-pressed={item.checked}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                  item.checked
                    ? 'bg-pine dark:bg-sage border-pine dark:border-sage text-white dark:text-night'
                    : 'border-ink-muted/45 dark:border-parchment-muted/45 bg-transparent hover:border-pine dark:hover:border-sage'
                } ${onToggleTask ? 'cursor-pointer' : 'cursor-default'}`}
              >
                {item.checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
              </button>
              <span
                className={`text-[15.5px] leading-[1.68] ${
                  item.checked
                    ? 'line-through text-ink-muted dark:text-parchment-muted'
                    : 'text-ink dark:text-parchment'
                }`}
              >
                {renderInline(item.text, `task-${item.lineIndex}`)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*•]\s+/.test(line)) {
      const start = i;
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${start}`}
          className="my-4 list-disc pl-5 space-y-1.5 text-[15.5px] leading-[1.68] text-ink dark:text-parchment marker:text-ink-muted dark:marker:text-parchment-muted"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ul-${start}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const start = i;
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${start}`}
          className="my-4 list-decimal pl-5 space-y-1.5 text-[15.5px] leading-[1.68] text-ink dark:text-parchment marker:font-mono marker:text-xs marker:text-ink-muted dark:marker:text-parchment-muted"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ol-${start}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph (combine adjacent plain lines)
    const start = i;
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s+|```|>|[-*•]\s+|\d+\.\s+|(-{3,}|\*{3,}|_{3,})$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p
        key={`p-${start}`}
        className="my-4 text-[15.5px] leading-[1.72] text-ink/95 dark:text-parchment/95"
      >
        {paraLines.map((pl, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(pl, `p-${start}-${idx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className="max-w-[68ch]">{blocks}</div>;
};
