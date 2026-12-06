import type { BuiltinCharacterId } from '../domain/characters';
import type { PersonalityConfig } from './types';
import { varesaPersonality } from './varesa';
import { yaeMikoPersonality } from './yae_miko';
import { raidenPersonality } from './raiden';

// The existing character IDs stay unchanged; the mapped type checks each association.
export const personalities = {
  varesa: varesaPersonality,
  yae: yaeMikoPersonality,
  raiden: raidenPersonality,
} as const satisfies { readonly [Id in BuiltinCharacterId]: PersonalityConfig & { readonly id: Id } };

function section(label: string, lines: readonly string[]) {
  return `${label}:\n${lines.map(line => `- ${line}`).join('\n')}`;
}

/** Pure formatting: no history, user profile, mutable affinity or learned memories. */
export function personalityInstruction(id: BuiltinCharacterId): string {
  const p = personalities[id];
  return [
    `PERSONAJE: ${p.displayName}`,
    `IDENTIDAD CANÓNICA: ${p.canonicalIdentity}`,
    `CONTEXTO DE GENSHIN IMPACT: ${p.worldContext}`,
    section('RASGOS PRINCIPALES', p.coreTraits),
    section('ADAPTACIÓN CONVERSACIONAL', p.conversationalAdaptation),
    section('ESTILO DE COMUNICACIÓN', p.communicationStyle),
    section('PAUTAS DE COMPORTAMIENTO', p.behaviorGuidelines),
    section('EVITA', p.avoid),
  ].join('\n\n');
}
