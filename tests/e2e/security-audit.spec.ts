import { expect, test } from '@playwright/test';

test('audit: Settings save, replace and delete with a fake native vault; chat files survive', async ({ page }) => {
  // Only the transport is replaced. This does NOT validate Android Keystore encryption.
  await page.route('**/src/services/native.ts*', route => route.fulfill({ contentType: 'application/javascript', body: `
    const files = new Map(); let key = '';
    export const isAndroid = true;
    export const Native = {
      readFile: async ({path}) => ({data:files.get(path) ?? null}),
      writeFile: async ({path,data}) => {files.set(path,data)},
      listFiles: async ({path}) => ({names:[...files.keys()].filter(p=>p.startsWith(path+'/')).map(p=>p.slice(path.length+1))}),
      deleteFile: async ({path}) => {files.delete(path)},
      keyStatus: async () => ({present:!!key}),
      saveKey: async ({key:value}) => {key=value},
      deleteKey: async () => {key=''},
      checkConnection: async () => {if(!key) throw {code:'NO_KEY'}},
      generate: async () => {if(!key) throw {code:'NO_KEY'}; return {text:'fixture',sources:[],truncated:false}}
    };
    window.__audit = { files:()=>[...files.entries()], keyIs:value=>key===value };
  ` }));
  await page.goto('/');
  await page.getByLabel('Nombre de perfil', { exact: true }).fill('Auditoría');
  await page.getByLabel('Nombre para conversaciones', { exact: true }).fill('Fixture');
  await page.getByRole('button', { name: 'Comenzar aventura' }).click();
  await page.locator('.character-card').filter({ hasText: 'Varesa' }).click();
  await page.getByRole('button', { name: 'Nueva conversación', exact: true }).first().click();
  await page.getByRole('button', { name: 'Modo General', exact: false }).click();
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  const key = page.getByLabel('API Key de Gemini', { exact: true });
  for (const [value, button] of [['fictitious-audit-credential-first', 'Guardar clave'], ['fictitious-audit-credential-second', 'Actualizar clave']]) {
    await key.fill(value);
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(key).toHaveValue('');
    await expect(page.getByText('Clave guardada en el almacén seguro de Android.', { exact: true })).toBeVisible();
    expect(await page.evaluate(value => (window as unknown as {__audit:{keyIs:(v:string)=>boolean}}).__audit.keyIs(value), value)).toBe(true);
  }
  const before = await page.evaluate(() => (window as unknown as {__audit:{files:()=>unknown}}).__audit.files());
  expect(JSON.stringify(before)).not.toContain('fictitious-audit-credential');
  await page.getByRole('button', { name: 'Eliminar clave', exact: true }).click();
  await expect(page.getByText('No hay una API Key guardada.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Comprobar conexión' })).toBeDisabled();
  expect(await page.evaluate(() => (window as unknown as {__audit:{files:()=>unknown}}).__audit.files())).toEqual(before);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('fictitious-audit-credential');
});

test('audit: malicious stored response executes nothing and makes no remote requests', async ({ page }) => {
  const remote: string[] = [];
  page.on('request', request => { if (new URL(request.url()).hostname !== '127.0.0.1') remote.push(request.url()); });
  await page.addInitScript(() => {
    const id = crypto.randomUUID(), now = new Date().toISOString();
    localStorage.setItem('genshin-chat:json:profile.json', JSON.stringify({schemaVersion:1,name:'Audit',chatName:'Fixture',avatar:'flower'}));
    localStorage.setItem(`genshin-chat:json:characters/varesa/chats/chat_${id}.json`, JSON.stringify({schemaVersion:1,id,character:'varesa',mode:'general',title:'Attack fixture',createdAt:now,updatedAt:now,messages:[{id:crypto.randomUUID(),role:'model',status:'sent',createdAt:now,text:'<script>window.auditExecuted=1</script>\n\n<img src="https://attacker.invalid/pixel" onerror="window.auditExecuted=1">\n\n<svg onload="window.auditExecuted=1"/>\n\n<iframe srcdoc="bad"/>\n\n![pixel](https://attacker.invalid/pixel)\n\n[bad](javascript:alert%281%29)\n\n```html\n<script>window.auditExecuted=1</script>\n```\n\n[fuente](https://example.invalid/document)'}]}));
  });
  await page.goto('/');
  await page.locator('.character-card').filter({hasText:'Varesa'}).click();
  await page.locator('.conversation-open').first().click();
  await expect(page.locator('.markdown')).toBeVisible();
  await expect(page.locator('.markdown script, .markdown img, .markdown svg, .markdown iframe')).toHaveCount(0);
  expect(await page.evaluate(() => 'auditExecuted' in window)).toBe(false);
  await expect(page.getByRole('link',{name:'fuente'})).toHaveAttribute('rel','noopener noreferrer');
  expect(remote).toEqual([]);
});
