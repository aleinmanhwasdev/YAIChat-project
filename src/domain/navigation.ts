import type { CharacterId } from './characters';
export type Page = 'home' | 'all' | 'history' | 'chat' | 'profile' | 'settings' | 'characters';
export type Route = { page: Page; character: CharacterId; chat: string | null };
export const initialRoute: Route = { page: 'home', character: 'varesa', chat: null };
