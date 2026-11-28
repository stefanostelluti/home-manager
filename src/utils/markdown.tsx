import React from 'react';

/**
 * Lightweight, safe Markdown renderer for room narrative comments.
 * Supports headings (#, ##, ###), bullet lists (- / *), bold (**text**),
 * italic (*text*), inline code (`code`), and clickable links ([label](url)).
 */
function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-stone-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[12px] text-stone-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (linkMatch) {
        tokens.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-700 underline decoration-amber-400 underline-offset-2 hover:text-amber-900"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(token);
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const SimpleMarkdown: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={`ul-${keyPrefix}`} className="my-1.5 ml-4 list-disc space-y-1 text-stone-700">
        {listItems.map((li, idx) => (
          <li key={idx}>{renderInline(li)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trimEnd();
    if (/^\s*[-*]\s+/.test(line)) {
      listItems.push(line.replace(/^\s*[-*]\s+/, ''));
      return;
    }
    flushList(String(idx));

    if (!line.trim()) {
      return;
    }
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={idx} className="mt-2 mb-1 text-xs font-semibold uppercase tracking-wide text-stone-800">
          {renderInline(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3 key={idx} className="mt-2 mb-1 text-sm font-semibold text-stone-900">
          {renderInline(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={idx} className="mt-2 mb-1 text-base font-semibold text-stone-900">
          {renderInline(line.slice(2))}
        </h2>
      );
    } else {
      elements.push(
        <p key={idx} className="my-1 leading-relaxed text-stone-700">
          {renderInline(line)}
        </p>
      );
    }
  });
  flushList('end');

  return <div className="text-sm">{elements}</div>;
};
