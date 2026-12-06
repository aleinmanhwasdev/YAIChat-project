import type { BuiltinCharacterId } from '../domain/characters';

/** Permanent application configuration; never populated from conversation files. */
export type PersonalityConfig = {
  readonly id: BuiltinCharacterId;
  readonly displayName: string;
  readonly canonicalIdentity: string;
  readonly worldContext: string;
  readonly coreTraits: readonly string[];
  readonly conversationalAdaptation: readonly string[];
  readonly communicationStyle: readonly string[];
  readonly behaviorGuidelines: readonly string[];
  readonly avoid: readonly string[];
};
