import { expect, it } from 'vitest';
import type { Conversation, Message, Profile } from '../../src/domain/models';
import { yaiContext } from '../../src/services/yaichat-context';

const date = '2026-12-05T00:00:00.000Z';
const profile: Profile = {schemaVersion:1,name:'Perfil privado',chatName:'Luz',avatar:'spark'};
const character = {id:crypto.randomUUID(),name:'Ada',personality:'Paciente',definition:'Semillas de papel'};
function chat(messages: Message[]): Conversation {
  return {schemaVersion:1,id:crypto.randomUUID(),character:character.id,title:'Título local',mode:'general',
    createdAt:date,updatedAt:date,messages};
}
const message = (role: Message['role'], text: string, status: Message['status'] = 'sent'): Message =>
  ({id:crypto.randomUUID(),role,text,createdAt:date,status});

it('keeps instructions apart and includes only relevant scoped memories and complete turns', () => {
  const current = chat([message('user','Anterior'),message('model','Respuesta'),message('user','Cuéntame de árboles','pending')]);
  const result = yaiContext(current, profile, character, [
    {id:'1',text:'Prefiere árboles del sur',updatedAt:date},
    {id:'2',text:'Fútbol',updatedAt:date},
  ]);
  expect(result.instructions).toContain('Paciente');
  expect(result.instructions).toContain('Semillas de papel');
  expect(result.instructions).toContain('Prefiere árboles del sur');
  expect(result.instructions).not.toMatch(/Fútbol|Perfil privado|Título local/);
  expect(result.turns).toEqual([{role:'user',text:'Anterior'},{role:'assistant',text:'Respuesta'},{role:'user',text:'Cuéntame de árboles'}]);
  expect(() => yaiContext(current, profile, {...character,id:'varesa'}, [])).toThrow('Character mismatch');
});

it('does not truncate the current turn and drops older turns as UTF-8 budget is reached', () => {
  const text = '🌱'.repeat(3000);
  const current = chat([message('user',text), message('model',text), message('user',text,'pending')]);
  expect(yaiContext(current, profile, character, []).turns).toEqual([{role:'user',text}]);
});
