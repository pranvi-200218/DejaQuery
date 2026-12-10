import { describe, it, expect } from 'vitest';
import { extractSearchQuery, renderMarkdown } from './queryUtils.js';

describe('extractSearchQuery', () => {
  it('extracts q from Google, Bing, DuckDuckGo, and Stack Overflow URLs', () => {
    expect(
      extractSearchQuery('https://www.google.com/search?q=git+rebase&oq=git')
    ).toBe('git rebase');
    expect(
      extractSearchQuery('https://www.bing.com/search?q=css+flexbox')
    ).toBe('css flexbox');
    expect(
      extractSearchQuery('https://duckduckgo.com/?q=python+list+sort&ia=web')
    ).toBe('python list sort');
    expect(
      extractSearchQuery('https://stackoverflow.com/search?q=docker+network')
    ).toBe('docker network');
  });

  it('returns null for unsupported hosts or missing q', () => {
    expect(extractSearchQuery('https://example.com/search?q=git')).toBeNull();
    expect(extractSearchQuery('https://duckduckgo.com/')).toBeNull();
    expect(extractSearchQuery('not-a-url')).toBeNull();
  });
});

describe('renderMarkdown', () => {
  it('renders headings, code blocks, lists, and escapes HTML', () => {
    const html = renderMarkdown(
      '# Title\n\nUse `git rebase -i`\n\n```bash\ngit rebase -i HEAD~3\n```\n\n- step 1\n<script>alert(1)</script>'
    );
    expect(html).toContain('<h3>Title</h3>');
    expect(html).toContain('<code>git rebase -i</code>');
    expect(html).toContain('<pre><code>git rebase -i HEAD~3</code></pre>');
    expect(html).toContain('<ul><li>step 1</li></ul>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
