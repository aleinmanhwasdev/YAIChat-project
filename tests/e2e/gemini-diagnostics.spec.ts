import { expect, test, type Page } from '@playwright/test';

async function diagnosticFixture(page: Page, minimalCode: 'TEXT_OK' | 'SERVICE_UNAVAILABLE') {
  await page.clock.install();
  await page.route('**/src/services/native.ts*', route => route.fulfill({ contentType: 'application/javascript', body: `
    const files=new Map([['profile.json',JSON.stringify({schemaVersion:1,name:'PRIVATE_PROFILE_FIXTURE',chatName:'PRIVATE_CHAT_NAME',avatar:'flower'})]]);
    const state={active:false,running:false,attempts:0,limit:3,waitMs:0,model:'gemini-4-hydrogen',apiVersion:'v1',thinkingLevel:'LOW',results:[],report:'',storageWarning:false};
    let last=-60000;window.__diagnosticCalls=[];window.__copiedReport='';
    function snapshot(){state.waitMs=Math.max(0,60000-(Date.now()-last));state.report='Genshin Chat — Diagnóstico Hydrogen\\nModelo: gemini-4-hydrogen\\nRazonamiento: LOW\\n'+state.results.map(r=>'HTTP: '+r.httpStatus+'; Resultado: '+r.code).join('\\n')+'\\nIntentos: '+state.attempts+'/3';return structuredClone(state)}
    export const isAndroid=true;
    export const Native={
      readFile:async({path})=>({data:files.get(path)??null}),writeFile:async({path,data})=>{files.set(path,data)},listFiles:async()=>({names:[]}),keyStatus:async()=>({present:true}),
      diagnosticStatus:async()=>snapshot(),
      startDiagnostics:async()=>{state.active=true;state.attempts=0;state.results=[];return snapshot()},
      finishDiagnostics:async()=>{state.active=false;return snapshot()},
      copyDiagnosticReport:async()=>{window.__copiedReport=snapshot().report},
      runDiagnostic:async(args)=>{
        if(!state.active||state.attempts>=3||snapshot().waitMs)throw{code:'DIAGNOSTIC_LIMIT',message:'fictitious-sensitive-body'};
        if(args.test==='varesa'&&state.results[1]?.code!=='TEXT_OK')throw{code:'DIAGNOSTIC_PREREQUISITE'};
        window.__diagnosticCalls.push(args);const i=state.attempts++;last=Date.now();
        const code=i===0?'METADATA_OK':i===1?${JSON.stringify(minimalCode)}:'SERVER_TIMEOUT';
        state.results.push({test:args.test,httpStatus:i===2?504:code==='SERVICE_UNAVAILABLE'?503:200,durationMs:[25,18400,33000][i],stage:i===2||code==='SERVICE_UNAVAILABLE'?'HTTP':'COMPLETE',code,finishReason:code==='TEXT_OK'?'STOP':'NONE',expectedOK:false});
        return snapshot();
      }
    };
  ` }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  return page.getByRole('region', { name: 'Diagnóstico de conexión Gemini', exact: true });
}

test('Hydrogen diagnostics require valid minimal text, enforce cooldown and copy only a local report', async ({ page }) => {
  const panel = await diagnosticFixture(page, 'TEXT_OK');
  await expect(panel).toContainText('gemini-4-hydrogen');
  await expect(panel).toContainText('Razonamiento LOW');
  expect(await page.evaluate(() => (window as unknown as { __diagnosticCalls: unknown[] }).__diagnosticCalls)).toEqual([]);
  await panel.getByRole('button', { name: 'Iniciar sesión de diagnóstico', exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { __diagnosticCalls: unknown[] }).__diagnosticCalls)).toEqual([]);
  await expect(page.getByRole('button', { name: 'Comprobar conexión', exact: true })).toBeDisabled();
  await panel.getByRole('button', { name: '1. Consultar modelo (GET)', exact: true }).click();
  await expect(panel).toContainText('Metadatos disponibles; generación POST no comprobada.');
  await page.clock.fastForward(59000);
  await expect(panel.getByRole('button', { name: '2. Generación mínima (POST)', exact: true })).toBeDisabled();
  await page.clock.fastForward(1000);
  await panel.getByRole('button', { name: '2. Generación mínima (POST)', exact: true }).click();
  await expect(panel).toContainText('Texto recibido; contenido excluido del informe.');
  await expect(panel.getByRole('button', { name: '3. Generación Varesa (POST)', exact: true })).toBeDisabled();
  await page.clock.fastForward(60000);
  // expectedOK is false: valid text unlocks Varesa without requiring a literal OK.
  await panel.getByRole('button', { name: '3. Generación Varesa (POST)', exact: true }).click();
  await expect(panel).toContainText('HTTP: 504');
  await expect(panel).toContainText('procesamiento en el servidor');
  await expect(panel).toContainText('Intentos: 3/3');
  await page.clock.fastForward(60000);
  for (const button of await panel.locator('.diagnostic-actions button').all()) await expect(button).toBeDisabled();
  const calls = await page.evaluate(() => (window as unknown as { __diagnosticCalls: { test: string; systemInstruction?: string }[] }).__diagnosticCalls);
  expect(calls.map(call => call.test)).toEqual(['model', 'minimal', 'varesa']);
  expect(calls[0]).not.toHaveProperty('systemInstruction'); expect(calls[1]).not.toHaveProperty('systemInstruction');
  expect(calls[2].systemInstruction).toContain('PERSONAJE: Varesa');
  expect(calls[2].systemInstruction).not.toContain('PRIVATE_'); expect(calls[2]).not.toHaveProperty('contents');
  await panel.getByRole('button', { name: 'Copiar informe anonimizado', exact: true }).click();
  const report = await page.evaluate(() => (window as unknown as { __copiedReport: string }).__copiedReport);
  expect(report).toContain('gemini-4-hydrogen'); expect(report).toContain('LOW'); expect(report).toContain('504');
  expect(report).not.toContain('PRIVATE_'); expect(report).not.toContain('PERSONAJE:');
  await panel.getByRole('button', { name: 'Finalizar sesión', exact: true }).click();
  await expect(panel).toContainText('Sesión cerrada');
  await expect(page.getByRole('button', { name: 'Comprobar conexión', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => (window as unknown as { __diagnosticCalls: unknown[] }).__diagnosticCalls.length)).toBe(3);
  await page.screenshot({ path: 'artifacts/hydrogen-diagnostics-r6/settings-simulated.png', fullPage: true });
});

test('failed minimal POST keeps Varesa disabled after cooldown and reopening Settings without another request', async ({ page }) => {
  const panel = await diagnosticFixture(page, 'SERVICE_UNAVAILABLE');
  await panel.getByRole('button', { name: 'Iniciar sesión de diagnóstico', exact: true }).click();
  await panel.getByRole('button', { name: '1. Consultar modelo (GET)', exact: true }).click();
  await page.clock.fastForward(60000);
  await panel.getByRole('button', { name: '2. Generación mínima (POST)', exact: true }).click();
  await page.clock.fastForward(120000);
  await expect(panel).toContainText('HTTP: 503');
  await expect(panel).toContainText('Varesa permanece bloqueada');
  await expect(panel.getByRole('button', { name: '3. Generación Varesa (POST)', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Mi rincón', exact: true }).click();
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  await expect(panel).toContainText('Intentos: 2/3');
  await expect(panel.getByRole('button', { name: '3. Generación Varesa (POST)', exact: true })).toBeDisabled();
  expect(await page.evaluate(() => (window as unknown as { __diagnosticCalls: unknown[] }).__diagnosticCalls.length)).toBe(2);
  await panel.getByRole('button', { name: 'Copiar informe anonimizado', exact: true }).click();
  await panel.getByRole('button', { name: 'Finalizar sesión', exact: true }).click();
  await expect(panel).toContainText('Sesión cerrada');
});
