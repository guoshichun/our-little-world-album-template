export const blockedIdentifierHashes: Set<string>;
export function identifiersIn(value: string): Set<string>;
export function originalProjectProblems(env: NodeJS.ProcessEnv, hashes?: Set<string>): string[];
export function demoProblems(env: NodeJS.ProcessEnv): string[];
export function demoMode(env: NodeJS.ProcessEnv): boolean;
export function assertDemoIsolation(env: NodeJS.ProcessEnv, hashes?: Set<string>): void;
