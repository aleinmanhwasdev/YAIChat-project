import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Markdown, safeUrl } from '../../src/components/Markdown';
import { Repository } from '../../src/storage/repository';
import { MemoryFiles } from '../helpers';
import { errorCode, explain } from '../../src/services/errors';

it('audit: hostile Markdown stays inert, including embedded HTML, SVG and URL schemes', () => {
  const payload = '<svg onload="window.auditExecuted=1"></svg>\n\n<iframe srcdoc="<script>alert(1)</script>"></iframe>\n\n<img src=x onerror="alert(1)">\n\n[x](javascript:alert%281%29)\n\n[x](data:text/html,test)\n\n![tracking](https://attacker.invalid/pixel)\n\n```html\n<script>window.auditExecuted=1</script>\n```';
  const html = renderToStaticMarkup(createElement(Markdown, { text: payload }));
  expect(html).not.toMatch(/<(script|svg|iframe|img)\b/i);
  expect(html).not.toMatch(/href="(?:javascript|data):/i);
  expect(html).toContain('&lt;script&gt;');
});

it('audit: URL normalization rejects control-character schemes and embedded credentials', () => {
  for (const value of ['java\nscript:alert(1)', ' JAVASCRIPT:alert(1)', 'data:text/html,hi', 'file:///data/data/x', 'content://private', 'intent://evil', '//evil.invalid', 'https://user:secret@evil.invalid']) expect(safeUrl(value)).toBe('');
  const html = renderToStaticMarkup(createElement(Markdown, { text: '[fuente](https://example.invalid/path)' }));
  expect(html).toContain('rel="noopener noreferrer"');
});

it('audit: manipulated identifiers cannot read, rename or remove any file', async () => {
  const files = new MemoryFiles(), repository = new Repository(files);
  await repository.initialize();
  const chat = await repository.create('varesa', 'general');
  const before = new Map(files.data);
  for (const id of ['../../profile', '%2e%2e%2fprofile', '/profile.json', 'x\u0000.json', chat.id + '/../../profile']) {
    await expect(repository.load('varesa', id)).rejects.toThrow();
    await expect(repository.rename('varesa', id, 'changed')).rejects.toThrow();
    await expect(repository.remove('varesa', id)).rejects.toThrow();
  }
  expect(files.data).toEqual(before);
});

it('audit: a valid filename containing a different character or chat identity fails closed', async () => {
  const files = new MemoryFiles(), repository = new Repository(files);
  await repository.initialize();
  const chat = await repository.create('varesa', 'general');
  files.data.set(`characters/yae_miko/chats/chat_${chat.id}.json`, JSON.stringify(chat));
  await expect(repository.load('yae', chat.id)).rejects.toThrow('STORAGE');
  const other = await repository.create('varesa', 'general');
  files.data.set(`characters/varesa/chats/chat_${other.id}.json`, JSON.stringify(chat));
  await expect(repository.load('varesa', other.id)).rejects.toThrow('STORAGE');
});

it('audit: provider details and fictitious secrets do not become UI errors', () => {
  for (const code of ['INVALID_KEY', 'QUOTA', 'TIMEOUT', 'OFFLINE', 'UNEXPECTED_CODE']) {
    const error = { code, message: 'fictitious-private-credential https://attacker.invalid' };
    expect(explain(error)).not.toContain('fictitious-private');
    expect(explain(error)).not.toContain('attacker.invalid');
    expect(errorCode(error)).toBe(code === 'UNEXPECTED_CODE' ? 'SERVICE' : code);
  }
});
