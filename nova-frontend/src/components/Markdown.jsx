// Lightweight markdown renderer — no external dependency.
// Supports: headings, bold, italic, inline code, code blocks, lists, links, paragraphs.

function renderInline(text) {
  const parts = [];
  // Order matters: code first so its contents aren't parsed further
  const regex = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m;
  let key = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('`')) {
      parts.push(<code key={key++} className="md-code">{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith('**')) {
      parts.push(<strong key={key++}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('*')) {
      parts.push(<em key={key++}>{tok.slice(1, -1)}</em>);
    } else {
      const [, label, url] = tok.match(/\[([^\]]+)\]\(([^)]+)\)/);
      parts.push(<a key={key++} href={url} target="_blank" rel="noreferrer">{label}</a>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function Markdown({ content }) {
  const lines = content.split('\n');
  const blocks = [];
  let list = [];
  let inCode = false;
  let codeBuf = [];

  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={blocks.length} className="md-list">
          {list.map((li, i) => <li key={i}>{renderInline(li)}</li>)}
        </ul>
      );
      list = [];
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        blocks.push(
          <pre key={blocks.length} className="md-pre"><code>{codeBuf.join('\n')}</code></pre>
        );
        codeBuf = [];
        inCode = false;
      } else {
        flushList();
        inCode = true;
      }
      continue;
    }
    if (inCode) { codeBuf.push(line); continue; }

    const trimmed = line.trim();
    if (!trimmed) { flushList(); continue; }

    const h = trimmed.match(/^(#{1,4})\s+(.*)/);
    if (h) {
      flushList();
      const level = h[1].length;
      const Tag = `h${Math.min(level + 2, 6)}`;
      blocks.push(<Tag key={blocks.length} className="md-h">{renderInline(h[2])}</Tag>);
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      list.push(trimmed.replace(/^[-*]\s+/, ''));
      continue;
    }
    flushList();
    blocks.push(<p key={blocks.length} className="md-p">{renderInline(trimmed)}</p>);
  }
  flushList();

  return <div className="markdown">{blocks}</div>;
}
