import { test, expect, type Page } from '@playwright/test';
async function onboarding(page: Page) {
  await page.goto('/');
  await page.getByLabel('Nombre de perfil', { exact: true }).fill('Luna');
  await page.getByLabel('Nombre para conversaciones', { exact: true }).fill('Sol');
  await page.getByRole('button', { name: 'Comenzar aventura' }).click();
  await expect(page.getByText('¡Bienvenido, Luna!')).toBeVisible();
}
const select = (page: Page, name: string) => page.locator('.character-card').filter({ hasText: name }).click();
async function create(page: Page, mode: 'General' | 'Personaje') {
  await page.getByRole('button', { name: 'Nueva conversación', exact: true }).first().click();
  await page.getByRole('button', { name: `Modo ${mode}`, exact: false }).click();
}
test('clean onboarding, independent names and profile persistence', async ({page}) => {
  await onboarding(page); await page.reload();
  await expect(page.getByText('¡Bienvenido, Luna!')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{ name:'Abrir perfil' }).click();
  await expect(page.locator('.profile-detail').filter({hasText:'Nombre para conversaciones'})).toContainText('Sol');
  await page.getByRole('button',{ name:'Editar mis nombres' }).click();
  await page.getByLabel('Nombre de perfil',{exact:true}).fill('Nueva Luna'); await page.getByLabel('Nombre para conversaciones',{exact:true}).fill('Nuevo Sol'); await page.getByRole('button',{name:'Guardar nombres'}).click();
  await page.reload(); await expect(page.getByText('¡Bienvenido, Nueva Luna!')).toBeVisible();
});
test('onboarding explains storage failures inside its modal and never claims success', async ({page}) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key,value) { if (key === 'genshin-chat:json:profile.json') throw new DOMException('Test quota','QuotaExceededError'); original.call(this,key,value); };
  });
  await page.goto('/'); await page.getByLabel('Nombre de perfil',{exact:true}).fill('Luna'); await page.getByLabel('Nombre para conversaciones',{exact:true}).fill('Sol'); await page.getByRole('button',{name:'Comenzar aventura'}).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('archivo local');
  await expect(page.getByRole('dialog')).toBeVisible(); expect(await page.evaluate(()=>localStorage.getItem('genshin-chat:json:profile.json'))).toBeNull();
});
test('zero chats per character, exact themes, multiple modes, rename and confirmed delete', async ({page}) => {
  await onboarding(page);
  for (const [name,id,paper] of [['Varesa','varesa','#fff7ef'],['Yae Miko','yae','#fff1f4'],['Raiden Shogun','raiden','#f7f1ff']]) {
    await select(page,name); await expect(page.getByText('Todo empieza con un hola')).toBeVisible();
    await expect(page.locator('.conversation-row')).toHaveCount(0);
    expect(await page.locator(`.theme-${id}`).evaluate(el => getComputedStyle(el).getPropertyValue('--paper').trim().toLowerCase())).toBe(paper);
    await page.getByRole('button',{name:'Volver a mi rincón'}).click();
  }
  await select(page,'Varesa'); await create(page,'General');
  await expect(page.getByText('Modo General',{exact:true})).toBeVisible(); await expect(page.locator('.message-row')).toHaveCount(0);
  await page.getByRole('button',{name:'Volver a conversaciones'}).click(); await create(page,'Personaje'); await page.getByRole('button',{name:'Volver a conversaciones'}).click();
  await expect(page.locator('.conversation-row')).toHaveCount(2);
  await page.getByRole('button',{name:'Opciones de Una nueva idea'}).click(); await page.getByRole('button',{name:'Renombrar',exact:true}).click(); await page.getByLabel('Título de la conversación').fill('Mi pregunta'); await page.getByRole('button',{name:'Guardar nombre'}).click();
  await page.getByRole('button',{name:'Opciones de Mi pregunta'}).click(); await page.getByRole('button',{name:'Eliminar',exact:true}).click(); await page.getByRole('button',{name:'Mejor conservarla'}).click(); await expect(page.locator('.conversation-row')).toHaveCount(2);
  await page.getByRole('button',{name:'Opciones de Mi pregunta'}).click(); await page.getByRole('button',{name:'Eliminar',exact:true}).click(); await page.getByRole('button',{name:'Sí, eliminar'}).click(); await expect(page.locator('.conversation-row')).toHaveCount(1);
  await page.reload(); await select(page,'Yae Miko'); await expect(page.locator('.conversation-row')).toHaveCount(0);
  await page.getByRole('button',{name:'Volver a mi rincón'}).click(); await select(page,'Varesa'); await expect(page.locator('.conversation-row')).toHaveCount(1);
});
test('failed web sends persist and retry without duplicate input or simulated replies', async ({page}) => {
  await onboarding(page); await select(page,'Varesa'); await create(page,'Personaje');
  await page.getByLabel('Mensaje para Varesa').fill('Mi mensaje de prueba'); await page.getByRole('button',{name:'Enviar mensaje'}).click();
  await expect(page.getByText('Las claves y la conexión real solo están disponibles', {exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Reintentar sin duplicar'}).click(); await expect(page.locator('.message-row.user')).toHaveCount(1); await expect(page.locator('.message-row.character')).toHaveCount(0);
  await page.reload(); await select(page,'Varesa'); await page.locator('.conversation-open').first().click();
  await expect(page.getByRole('log').getByText('Mi mensaje de prueba',{exact:true})).toBeVisible(); await expect(page.getByRole('button',{name:'Reintentar sin duplicar'})).toBeVisible();
});
test('browser credentials are disabled and no external requests occur', async ({page}) => {
  const destinations: string[] = [];page.on('request',r => {if (!new URL(r.url()).hostname.match(/^(127\.0\.0\.1|localhost)$/)) destinations.push(r.url());});
  await onboarding(page); await page.getByRole('button',{name:'Ajustes',exact:true}).click();
  await expect(page.getByLabel('API Key de Gemini',{exact:true})).toBeDisabled();
  await expect(page.getByLabel('Modelo de conversación')).toBeDisabled(); expect(destinations).toEqual([]);
});
test('long Markdown replies remain readable and never load remote content', async ({page}) => {
  await page.setViewportSize({width:390,height:844}); await onboarding(page);
  await page.evaluate(() => {
    const id = crypto.randomUUID(), now = new Date().toISOString();
    const chat = { schemaVersion:1, id, character:'varesa', title:'Fixture de Markdown', mode:'general', createdAt:now, updatedAt:now,
      messages:[{id:crypto.randomUUID(),role:'model',status:'sent',createdAt:now,text:'## Respuesta de prueba\n\nUna explicación con **formato**.\n\n```typescript\nconst mensaje = "'+ 'x'.repeat(300)+'";\n```\n\n![Imagen remota](https://example.org/tracker.png)\n\n<script>window.shouldNeverExecute = true</script>\n\n'+ 'Contenido extenso. '.repeat(800)}] };
    localStorage.setItem(`genshin-chat:json:characters/varesa/chats/chat_${id}.json`,JSON.stringify(chat));
  });
  await page.reload(); await select(page,'Varesa'); await page.locator('.conversation-open').click();
  await expect(page.getByRole('heading',{name:'Respuesta de prueba'})).toBeAttached(); await expect(page.locator('.markdown img')).toHaveCount(0);
  expect(await page.evaluate(()=> 'shouldNeverExecute' in window)).toBe(false);
  expect(await page.locator('.message-bubble').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  expect(await page.evaluate(()=> document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.code-block pre').evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
});
for (const width of [360,390,600,840]) test(`responsive ${width}px: layout, dialogs, chat and large fonts`, async ({page}) => {
  await page.setViewportSize({width,height:900}); await onboarding(page);
  await expect(page.locator('.character-card')).toHaveCount(3);
  const assertFits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await assertFits(); await page.screenshot({path:`artifacts/screenshots/home-${width}.png`,fullPage:true});
  await select(page,'Raiden Shogun'); await create(page,'General');
  await expect(page.getByLabel('Mensaje para Raiden Shogun')).toBeVisible(); await assertFits();
  expect(await page.getByLabel('Mensaje para Raiden Shogun').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  const send = await page.getByRole('button',{name:'Enviar mensaje'}).boundingBox(); expect(send?.width).toBeGreaterThanOrEqual(48); expect(send?.height).toBeGreaterThanOrEqual(48);
  await page.screenshot({path:`artifacts/screenshots/chat-${width}.png`,fullPage:true});
  await page.evaluate(()=>document.documentElement.style.fontSize='24px'); await assertFits();
  await page.getByRole('button',{name:'Volver a conversaciones'}).click(); await assertFits();
  await page.setViewportSize({width:Math.max(840,width),height:390}); await assertFits();
});
