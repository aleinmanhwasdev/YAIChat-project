import type { Page } from '@playwright/test';

export async function simulateAndroid(page: Page, corrupt = false) {
  // This fixture replaces only the Android transport. No provider or Keystore is contacted.
  await page.route('**/src/services/native.ts', route => route.fulfill({
    contentType: 'application/javascript', body: 'export const isAndroid = true; export const Native = {};',
  }));
  await page.route('**/src/services/alpha-native.ts', route => route.fulfill({contentType: 'application/javascript', body: `
    let corrupt = ${corrupt};
    let profile = corrupt ? {schemaVersion:1,name:'Fixture',chatName:'Audit',avatar:'flower'} : null;
    let activeProvider = 'gemini';
    const chats = new Map(), keys = new Map(), models = new Map(), cache = new Map();
    const summary = ({messages,...value}) => ({...value, count:messages.length, preview:messages.at(-1)?.text ?? ''});
    const identifiers = {gemini:'gemini-3.8-flash',grok:'grok-4.7',openai:'gpt-6-luna'};
    const fixtures = ['varesa','yae','raiden'].map((id,index) => ({
      id,name:['Varesa','Yae Miko','Raiden Shogun'][index],builtin:true,personality:'',definition:'',
    }));
    export const AlphaNative = {
      initialize:async () => ({profile,chats:[...chats.values()].map(summary)}),
      saveProfile:async ({value}) => {profile=value},
      listCharacters:async () => ({items:fixtures}),
      listMemories:async () => ({items:[]}),
      saveChat:async ({chat}) => {chats.set(chat.id,chat)},
      loadChat:async ({id}) => chats.get(id),
      keyStatus:async ({provider}) => {if(corrupt && provider==='gemini')throw {code:'STORAGE'};return {present:keys.has(provider)}},
      saveKey:async ({provider,key}) => {keys.set(provider,key);cache.delete(provider)},
      deleteKey:async ({provider}) => {if(provider==='gemini')corrupt=false;keys.delete(provider);cache.delete(provider)},
      getCatalog:async ({provider}) => ({
        ...(cache.get(provider)??{items:[],fetchedAt:0,fresh:false}), selectedProvider:activeProvider,
        selectedModel:models.get(activeProvider), remembered:models.get(provider),
      }),
      refreshCatalog:async ({provider}) => {
        if(!keys.has(provider))throw {code:'NO_KEY'};
        const id=identifiers[provider], value={items:[{id,label:id,inputLimit:100000}],fetchedAt:Date.now(),fresh:true};
        cache.set(provider,value);return value;
      },
      selectModel:async ({provider,model}) => {
        if(!cache.get(provider)?.items.some(item=>item.id===model))throw {code:'MODEL_UNAVAILABLE'};
        models.set(provider,model);activeProvider=provider;
      },
    };
    window.__audit={files:()=>[profile,...chats.values()],keyIs:value=>keys.get('gemini')===value};
    window.__remediationFiles=window.__audit.files;
  `}));
}
