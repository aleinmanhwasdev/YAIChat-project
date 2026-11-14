import { expect, test } from '@playwright/test';

test('remediation: corrupt credential store can be reset without deleting profile or conversations', async ({page}) => {
  await page.route('**/src/services/native.ts*', route => route.fulfill({contentType:'application/javascript',body:`
    const profile=JSON.stringify({schemaVersion:1,name:'Fixture',chatName:'Audit',avatar:'flower'});
    const files=new Map([['profile.json',profile]]); let corrupt=true;
    export const isAndroid=true;
    export const Native={
      readFile:async({path})=>({data:files.get(path)??null}),
      listFiles:async({path})=>({names:[...files.keys()].filter(p=>p.startsWith(path+'/')).map(p=>p.slice(path.length+1))}),
      writeFile:async({path,data})=>{files.set(path,data)},
      deleteFile:async({path})=>{files.delete(path)},
      keyStatus:async()=>{if(corrupt)throw{code:'STORAGE'};return{present:false}},
      deleteKey:async()=>{corrupt=false}
    };
    window.__remediationFiles=()=>[...files.entries()];
  `}));
  await page.goto('/');
  await page.locator('.character-card').filter({hasText:'Varesa'}).click();
  await page.getByRole('button',{name:'Nueva conversación',exact:true}).first().click();
  await page.getByRole('button',{name:'Modo General',exact:false}).click();
  await page.getByRole('button',{name:'Ajustes',exact:true}).click();
  await expect(page.getByText('No se pudo leer el estado de la clave guardada.')).toBeVisible();
  const before=await page.evaluate(()=>(window as unknown as {__remediationFiles:()=>unknown}).__remediationFiles());
  await page.getByRole('button',{name:'Restablecer clave local'}).click();
  await expect(page.getByText('No hay una API Key guardada.',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>(window as unknown as {__remediationFiles:()=>unknown}).__remediationFiles())).toEqual(before);
  await expect(page.getByRole('button',{name:'Eliminar clave',exact:true})).toBeDisabled();
  await expect(page.getByText('Eliminar la clave local conserva tus conversaciones, pero no la revoca en Google.',{exact:false})).toBeVisible();
});

test('remediation: compatibility page is local and readable with JavaScript disabled', async ({browser}) => {
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage();
  const remote:string[]=[];
  page.on('request',request=>{if(new URL(request.url()).hostname!=='127.0.0.1')remote.push(request.url());});
  await page.goto('http://127.0.0.1:5173/unsupported.html');
  await expect(page.getByRole('heading',{name:'Vamos a preparar tu rincón'})).toBeVisible();
  expect(remote).toEqual([]);
  await context.close();
});
