'use client';

import { useState } from 'react';

const S = {
  h: { margin: '12px 0 6px', fontWeight: 900, lineHeight: 1.7, color: '#201c2c' },
  p: { margin: '4px 0' },
  list: { margin: '6px 0', paddingRight: '22px', paddingLeft: 0 },
  li: { margin: '3px 0' },
  quote: { margin: '8px 0', padding: '6px 12px', borderRight: '3px solid #6B3FE7', background: '#f6f1ff', borderRadius: '10px', color: '#4a4458' },
  hr: { border: 0, borderTop: '1px solid #f0e4d9', margin: '12px 0' },
  inlineCode: { background: '#f4f0fb', color: '#4a25c8', padding: '1px 6px', borderRadius: '6px', fontSize: '13px', fontFamily: 'monospace', direction: 'ltr', unicodeBidi: 'embed' },
  codeWrap: { margin: '8px 0', borderRadius: '14px', overflow: 'hidden', border: '1px solid #2a2440', direction: 'ltr' },
  codeHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#2a2440', color: '#c9c2dc', padding: '6px 10px', fontSize: '12px', fontFamily: 'monospace' },
  copy: { background: 'transparent', border: '1px solid #4a4266', color: '#fff', borderRadius: '8px', padding: '3px 9px', fontSize: '11px', fontFamily: 'sans-serif' },
  pre: { margin: 0, padding: '12px', background: '#1b1630', color: '#f1edff', fontSize: '13px', lineHeight: 1.7, overflowX: 'auto', whiteSpace: 'pre', fontFamily: 'monospace', textAlign: 'left' },
  tableWrap: { overflowX: 'auto', margin: '8px 0' },
  table: { borderCollapse: 'collapse', fontSize: '13px', minWidth: '100%' },
  th: { background: '#f6f1ff', border: '1px solid #ece4f8', padding: '7px 10px', fontWeight: 900, textAlign: 'right', whiteSpace: 'nowrap' },
  td: { border: '1px solid #f0e9e2', padding: '7px 10px', textAlign: 'right', verticalAlign: 'top' }
};

function inline(text, key) {
  const parts = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*\n]*?\*)/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) {
      parts.push(<strong key={key + '-' + i++}>{t.slice(2, -2)}</strong>);
    } else if (t.startsWith('`')) {
      parts.push(<code key={key + '-' + i++} style={S.inlineCode}>{t.slice(1, -1)}</code>);
    } else {
      parts.push(<em key={key + '-' + i++}>{t.slice(1, -1)}</em>);
    }
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function CodeBlock({ code, lang }) {
  const [done, setDone] = useState(false);

  function copy() {
    try {
      navigator.clipboard.writeText(code);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch (e) {}
  }

  return (
    <div style={S.codeWrap}>
      <div style={S.codeHead}>
        <span>{lang || 'code'}</span>
        <button style={S.copy} onClick={copy}>{done ? 'کپی شد' : 'کپی'}</button>
      </div>
      <pre style={S.pre}>{code}</pre>
    </div>
  );
}

function cells(line) {
  let t = line.trim();
  if (t.startsWith('|')) t = t.slice(1);
  if (t.endsWith('|')) t = t.slice(0, -1);
  return t.split('|').map(c => c.trim());
}

const UL = /^[-*•]\s+(.*)$/;
const OL = /^([0-9۰-۹]+)[.)]\s+(.*)$/;

function isBlock(t) {
  return t.startsWith('```') || /^#{1,6}\s/.test(t) || t.startsWith('|') ||
    t.startsWith('>') || UL.test(t) || OL.test(t) || /^(-{3,}|\*{3,}|_{3,})$/.test(t);
}

function toNumber(n) {
  return parseInt(n.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)), 10) || 1;
}

export default function Markdown({ text }) {
  const lines = (text || '').replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const t = lines[i].trim();

    if (t.startsWith('```')) {
      const lang = t.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      out.push(<CodeBlock key={k++} code={buf.join('\n')} lang={lang} />);
      continue;
    }

    if (!t) { i++; continue; }

    const h = t.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const size = [0, 19, 17, 16, 15, 15, 15][h[1].length];
      out.push(<div key={k++} style={{ ...S.h, fontSize: size + 'px' }}>{inline(h[2], 'h' + k)}</div>);
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) {
      out.push(<hr key={k++} style={S.hr} />);
      i++;
      continue;
    }

    if (t.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(lines[i]);
        i++;
      }
      const data = rows
        .filter(r => !(/^[\s:|-]+$/.test(r.trim()) && r.includes('-')))
        .map(cells);
      if (data.length > 0) {
        const head = data[0];
        const body = data.slice(1);
        out.push(
          <div key={k++} style={S.tableWrap}>
            <table style={S.table}>
              <thead>
                <tr>{head.map((c, j) => <th key={j} style={S.th}>{inline(c, 'th' + j)}</th>)}</tr>
              </thead>
              <tbody>
                {body.map((r, ri) => (
                  <tr key={ri}>{r.map((c, j) => <td key={j} style={S.td}>{inline(c, 'td' + ri + j)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    if (t.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push(
        <div key={k++} style={S.quote}>
          {buf.map((b, j) => <div key={j}>{inline(b, 'q' + j)}</div>)}
        </div>
      );
      continue;
    }

    if (UL.test(t)) {
      const items = [];
      while (i < lines.length && UL.test(lines[i].trim())) {
        items.push(lines[i].trim().match(UL)[1]);
        i++;
      }
      out.push(
        <ul key={k++} style={S.list}>
          {items.map((it, j) => <li key={j} style={S.li}>{inline(it, 'u' + k + j)}</li>)}
        </ul>
      );
      continue;
    }

    if (OL.test(t)) {
      const items = [];
      const start = toNumber(t.match(OL)[1]);
      while (i < lines.length && OL.test(lines[i].trim())) {
        items.push(lines[i].trim().match(OL)[2]);
        i++;
      }
      out.push(
        <ol key={k++} start={start} style={S.list}>
          {items.map((it, j) => <li key={j} style={S.li}>{inline(it, 'o' + k + j)}</li>)}
        </ol>
      );
      continue;
    }

    const buf = [];
    while (i < lines.length && lines[i].trim() && !isBlock(lines[i].trim())) {
      buf.push(lines[i].trim());
      i++;
    }
    out.push(
      <p key={k++} style={S.p}>
        {buf.map((b, j) => (
          <span key={j}>
            {inline(b, 'p' + k + j)}
            {j < buf.length - 1 && <br />}
          </span>
        ))}
      </p>
    );
  }

  return <div style={{ whiteSpace: 'normal' }}>{out}</div>;
}
