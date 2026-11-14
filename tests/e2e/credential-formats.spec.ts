import { expect, test } from '@playwright/test';

test('testing: long dotted credentials stay hidden and reach native transport unchanged; errors are distinct', async ({page}) => {
  // This transport fixture tests React behavior, not Android encryption or Google's acceptance.
  await page.route('**/src/services/native.ts*',route=>route.fulfill({contentType:'application/javascript',body:`
    const files=new Map([['profile.json',JSON.stringify({schemaVersion:1,name:'Fixture',chatName:'Audit',avatar:'flower'})]]);
    let key='';const received=[];window.__nextCredentialError='';window.__receivedCredentials=received;
    export const isAndroid=true;
    export const Native={
      readFile:async({path})=>({data:files.get(path)??null}),
      writeFile:async({path,data})=>{files.set(path,data)},
      listFiles:async()=>({names:[]}),
      keyStatus:async()=>({present:!!key}),
      saveKey:async({key:value})=>{received.push(value);if(value.startsWith(' '))throw{code:'KEY_FORMAT',message:'fictitious-sensitive-body'};key=value},
      deleteKey:async()=>{key=''},
      checkConnection:async()=>{throw{code:window.__nextCredentialError,message:'fictitious-sensitive-body'}}
    };
  `}));
  await page.goto('/');
  await page.getByRole('button',{name:'Ajustes',exact:true}).click();
  const input=page.getByLabel('API Key de Gemini',{exact:true});
  await expect(input).toHaveAttribute('type','password');
  const value='AQ.fictitious.authorization-key_'+ 'x'.repeat(400);
  await input.fill(value);
  await page.getByRole('button',{name:'Guardar clave',exact:true}).click();
  await expect(input).toHaveValue('');
  expect(await page.evaluate(()=>(window as unknown as {__receivedCredentials:string[]}).__receivedCredentials[0])).toBe(value);
  await expect(input).toHaveAttribute('type','password');
  await input.fill(' '+value);
  await page.getByRole('button',{name:'Actualizar clave',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('No se envió a Google');
  expect(await page.evaluate(()=>(window as unknown as {__receivedCredentials:string[]}).__receivedCredentials[1])).toBe(' '+value);
  for(const [code,text] of [['INVALID_KEY','Google rechazó'],['PERMISSION_DENIED','Google denegó'],['MODEL_UNAVAILABLE','modelo configurado'],['QUOTA','cuota'],['OFFLINE','internet']]) {
    await page.evaluate(code=>{(window as unknown as {__nextCredentialError:string}).__nextCredentialError=code;},code);
    await page.getByRole('button',{name:'Comprobar conexión',exact:true}).click();
    await expect(page.getByRole('alert')).toContainText(text);
    await expect(page.getByRole('alert')).not.toContainText('fictitious-sensitive-body');
  }
});
