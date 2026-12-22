export type ClassValue = string | false | null | undefined;

export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);