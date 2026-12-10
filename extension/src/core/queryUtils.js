const ALLOWED_SEARCH_HOSTS = [
  'www.google.com',
  'www.bing.com',
  'duckduckgo.com',
  'stackoverflow.com',
];

/**
 * Extracts the `q` query parameter from supported search engine URLs.
 * Never reads page content. Returns null if unsupported or missing.
 */
export function extractSearchQuery(urlString) {
  try {
    const url = new URL(urlString);
    if (!ALLOWED_SEARCH_HOSTS.includes(url.hostname)) {
      return null;
    }
    if (url.hostname === 'duckduckgo.com' && !url.searchParams.has('q')) {
      return null;
    }
    const q = url.searchParams.get('q');
    return q && q.trim() ? q.trim() : null;
  } catch {
    return null;
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Minimal, XSS-safe Markdown renderer for cheat-sheet recall cards.
 * Supports fenced code blocks, inline code, headings, bold, italic, and lists.
 */
export function renderMarkdown(md) {
  if (!md || typeof md !== 'string') return '';

  const codeBlocks = [];
  let text = md.replace(/```([\w-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(
      `<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`
    );
    return `\u0000CODEBLOCK_${idx}\u0000`;
  });

  text = escapeHtml(text);

  // Inline code
  text = text.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  // Bold & italic
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  const lines = text.split(/\r?\n/);
  const htmlLines = [];
  let inList = false;

  for (const line of lines) {
    if (line.includes('\u0000CODEBLOCK_')) {
      if (inList) {
        htmlLines.push('</ul>');
        inList = false;
      }
      htmlLines.push(line);
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      if (inList) {
        htmlLines.push('</ul>');
        inList = false;
      }
      const level = headingMatch[1].length + 2; // h3..h5 inside card
      htmlLines.push(`<h${level}>${headingMatch[2]}</h${level}>`);
      continue;
    }

    const listMatch = line.match(/^[-*]\s+(.+)$/);
    if (listMatch) {
      if (!inList) {
        htmlLines.push('<ul>');
        inList = true;
      }
      htmlLines.push(`<li>${listMatch[1]}</li>`);
      continue;
    }

    if (inList) {
      htmlLines.push('</ul>');
      inList = false;
    }

    if (line.trim() === '') {
      htmlLines.push('<br />');
    } else {
      htmlLines.push(`<p>${line}</p>`);
    }
  }

  if (inList) {
    htmlLines.push('</ul>');
  }

  let html = htmlLines.join('');
  codeBlocks.forEach((block, idx) => {
    html = html.replace(`\u0000CODEBLOCK_${idx}\u0000`, block);
  });

  return html;
}
