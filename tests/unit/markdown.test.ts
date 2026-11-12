import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { Markdown, safeUrl } from '../../src/components/Markdown';
describe('untrusted provider Markdown', () => {
  it('renders code, paragraphs, lists and tables without remote images or raw HTML', () => {
    const markup = renderToStaticMarkup(createElement(Markdown,{text:'Hola\n\n**Texto**\n\n- uno\n- dos\n\n```ts\nconst x = 1;\n```\n\n![rastrear](https://example.org/image.png)\n\n<script>alert(1)</script>\n\n| A | B |\n| - | - |\n| 1 | 2 |'}));
    expect(markup).toContain('<strong>Texto</strong>'); expect(markup).toContain('<pre>'); expect(markup).toContain('<table>'); expect(markup).toContain('<li>uno</li>'); expect(markup).not.toContain('<img'); expect(markup).not.toContain('<script');
  });
  it('allows only explicit http(s) links without credentials', () => {
    expect(safeUrl('https://example.org/docs')).toBe('https://example.org/docs');
    for (const url of ['javascript:alert(1)','data:text/html,hello','file:///etc/passwd','https://user:pass@example.org','/relative']) expect(safeUrl(url)).toBe('');
  });
});
