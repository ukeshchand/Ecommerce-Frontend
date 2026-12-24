import { Fragment } from 'react';
import { Link } from 'react-router-dom';

/*
 * Safe Markdown renderer for admin-written content pages.
 * It builds React elements directly: raw HTML in the source is shown as text,
 * never injected (no dangerouslySetInnerHTML). Links are limited to http(s),
 * mailto, tel and site-relative paths.
 *
 * Supported: # headings, paragraphs, - / * / 1. lists, > quotes, --- rules,
 * **bold**, *italic* / _italic_, `code`, [text](url), line breaks.
 */

function safeHref(url) {
  const value = String(url || '').trim();
  if (value.startsWith('/') && !value.startsWith('//')) return { internal: true, href: value };
  try {
    const parsed = new URL(value);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) return { internal: false, href: parsed.href };
  } catch {
    /* not a URL */
  }
  return null;
}

const INLINE_RE = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/;

function renderInline(text, keyPrefix) {
  const out = [];
  let rest = text;
  let i = 0;
  while (rest) {
    const match = INLINE_RE.exec(rest);
    if (!match) {
      out.push(rest);
      break;
    }
    if (match.index > 0) out.push(rest.slice(0, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith('**') || token.startsWith('__')) {
      out.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (token.startsWith('`')) {
      out.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('[')) {
      const [, label, url] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      const link = safeHref(url);
      if (!link) out.push(label);
      else if (link.internal) out.push(<Link key={key} to={link.href}>{label}</Link>);
      else out.push(<a key={key} href={link.href} target="_blank" rel="noopener noreferrer">{label}</a>);
    } else {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    }
    rest = rest.slice(match.index + token.length);
  }
  return out;
}

function withBreaks(lines, keyPrefix) {
  return lines.map((line, idx) => (
    <Fragment key={`${keyPrefix}-l${idx}`}>
      {idx > 0 && <br />}
      {renderInline(line, `${keyPrefix}-l${idx}`)}
    </Fragment>
  ));
}

function parseBlocks(source) {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) { blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() }); i += 1; continue; }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { blocks.push({ type: 'hr' }); i += 1; continue; }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { quote.push(lines[i].replace(/^\s*>\s?/, '')); i += 1; }
      blocks.push({ type: 'quote', lines: quote });
      continue;
    }

    const listMatch = /^\s*([-*+]|\d+[.)])\s+/.exec(line);
    if (listMatch) {
      const ordered = /\d/.test(listMatch[1]);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, ''));
        i += 1;
      }
      blocks.push({ type: ordered ? 'ol' : 'ul', items });
      continue;
    }

    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6})\s|^\s*>|^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: 'p', lines: para });
  }
  return blocks;
}

export default function Markdown({ source, className = '' }) {
  const blocks = parseBlocks(source);
  return (
    <div className={`markdown ${className}`.trim()}>
      {blocks.map((block, idx) => {
        const key = `b${idx}`;
        switch (block.type) {
          case 'heading': {
            const Tag = `h${Math.min(block.level + 1, 6)}`; // the page title is the h1
            return <Tag key={key}>{renderInline(block.text, key)}</Tag>;
          }
          case 'hr': return <hr key={key} />;
          case 'quote': return <blockquote key={key}>{withBreaks(block.lines, key)}</blockquote>;
          case 'ul': return <ul key={key}>{block.items.map((it, j) => <li key={j}>{renderInline(it, `${key}-${j}`)}</li>)}</ul>;
          case 'ol': return <ol key={key}>{block.items.map((it, j) => <li key={j}>{renderInline(it, `${key}-${j}`)}</li>)}</ol>;
          default: return <p key={key}>{withBreaks(block.lines, key)}</p>;
        }
      })}
    </div>
  );
}
