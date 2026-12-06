import { expect, test, type Page } from '@playwright/test';
import { simulateAndroid } from './alpha-bridge';

async function start(page: Page) {
  await page.goto('/');
  await page.getByLabel('Nombre de perfil', {exact:true}).fill('Perfil Alpha');
  await page.getByLabel('Nombre para conversaciones', {exact:true}).fill('Luz');
  await page.getByRole('button', {name:'Comenzar aventura'}).click();
}

test('personalized character and manual memories stay independent after reload', async ({page}) => {
  await start(page);
  await page.getByRole('button',{name:'Crear o gestionar personajes'}).click();
  await page.getByLabel('Nombre',{exact:true}).fill('Bibliotecaria');
  await page.getByLabel('Personalidad',{exact:true}).fill('Habla despacio');
  await page.getByLabel('Definición',{exact:true}).fill('Cuida un archivo');
  await page.getByRole('button',{name:'Guardar personaje'}).click();
  await page.getByLabel('Recuerdo',{exact:true}).fill('Luz prefiere ciencia ficción');
  await page.getByRole('button',{name:'Añadir recuerdo'}).click();
  await expect(page.getByText('Luz prefiere ciencia ficción')).toBeVisible();
  await page.getByRole('button',{name:'Editar recuerdo'}).click();
  await page.getByLabel('Recuerdo',{exact:true}).fill('Luz prefiere fantasía');
  await page.getByRole('button',{name:'Guardar cambios'}).click();
  await page.reload();
  await page.locator('.character-card').filter({hasText:'Bibliotecaria'}).click();
  await page.getByRole('button',{name:'Nueva conversación',exact:true}).first().click();
  await page.getByRole('button',{name:'Modo General',exact:false}).click();
  await expect(page.locator('.message-row')).toHaveCount(0);
  await page.getByRole('button',{name:'Volver a conversaciones'}).click();
  await page.getByRole('button',{name:'Volver a mi rincón'}).click();
  await page.getByRole('button',{name:'Crear o gestionar personajes'}).click();
  await page.getByLabel('Personaje',{exact:true}).selectOption({label:'Varesa'});
  await expect(page.getByText('Luz prefiere fantasía')).toHaveCount(0);
  await page.getByLabel('Personaje',{exact:true}).selectOption({label:'Bibliotecaria'});
  await expect(page.getByText('Luz prefiere fantasía')).toBeVisible();
  await page.getByRole('button',{name:'Eliminar recuerdo'}).click();
  await expect(page.getByText('Luz prefiere fantasía')).toHaveCount(0);
});

test('dynamic provider selection preserves conversations and credential independence with a mock bridge', async ({page}) => {
  await simulateAndroid(page);
  await start(page);
  await page.locator('.character-card').filter({hasText:'Varesa'}).click();
  await page.getByRole('button',{name:'Nueva conversación',exact:true}).first().click();
  await page.getByRole('button',{name:'Modo General',exact:false}).click();
  await page.getByRole('button',{name:'Ajustes',exact:true}).click();
  for (const [provider, label, model] of [
    ['gemini','Gemini','gemini-3.8-flash'],['grok','xAI Grok','grok-4.7'],['openai','OpenAI GPT','gpt-6-luna'],
  ]) {
    await page.getByLabel('Proveedor',{exact:true}).selectOption(provider);
    await expect(page.getByRole('button',{name:'Comprobar conexión'})).toBeDisabled();
    await page.getByLabel(`API Key de ${label}`,{exact:true}).fill(`fixture-${provider}-not-a-real-key`);
    await page.getByRole('button',{name:'Guardar clave'}).click();
    await page.getByRole('button',{name:'Comprobar conexión'}).click();
    await page.getByLabel('Modelo de conversación').selectOption(model);
    await page.getByRole('button',{name:'Usar este modelo'}).click();
    await expect(page.getByText(`Modelo activo: ${model}`)).toBeVisible();
  }
  await page.getByLabel('Proveedor',{exact:true}).selectOption('gemini');
  await expect(page.getByText('Clave guardada en el almacén seguro de Android.')).toBeVisible();
  await page.getByRole('button',{name:'Conversaciones',exact:false}).first().click();
  await expect(page.locator('.conversation-open')).toContainText('Una nueva idea');
});
