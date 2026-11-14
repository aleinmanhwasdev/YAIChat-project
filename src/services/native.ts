import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Source } from '../domain/models';

export type DiagnosticKind = 'model' | 'minimal' | 'varesa';
export interface DiagnosticResult {
  test: DiagnosticKind; httpStatus: number | null; durationMs: number; stage: string; code: string; finishReason: string; expectedOK: boolean;
}
export interface DiagnosticStatus {
  active: boolean; running: boolean; attempts: number; limit: number; waitMs: number;
  model: string; apiVersion: string; thinkingLevel: string; results: DiagnosticResult[]; report: string; storageWarning: boolean;
}

export interface NativeBridge {
  readFile(args: { path: string }): Promise<{ data: string | null }>;
  writeFile(args: { path: string; data: string }): Promise<void>;
  deleteFile(args: { path: string }): Promise<void>;
  listFiles(args: { path: string }): Promise<{ names: string[] }>;
  keyStatus(): Promise<{ present: boolean }>;
  saveKey(args: { key: string }): Promise<void>;
  deleteKey(): Promise<void>;
  checkConnection(): Promise<void>;
  diagnosticStatus(): Promise<DiagnosticStatus>;
  startDiagnostics(): Promise<DiagnosticStatus>;
  finishDiagnostics(): Promise<DiagnosticStatus>;
  runDiagnostic(args: { test: DiagnosticKind; systemInstruction?: string }): Promise<DiagnosticStatus>;
  copyDiagnosticReport(): Promise<void>;
  generate(args: { requestId: string; systemInstruction: string; contents: { role: 'user' | 'model'; parts: { text: string }[] }[] }): Promise<{ text: string; sources: Source[]; truncated: boolean }>;
}
export const Native = registerPlugin<NativeBridge>('GenshinNative');
export const isAndroid = Capacitor.getPlatform() === 'android';
