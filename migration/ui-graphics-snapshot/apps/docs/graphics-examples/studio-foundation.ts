/** Private documentation infrastructure. Not a library entry point. */
export type StudioPreset<T> = Readonly<{ label: string; create: () => T }>;
export type StudioEvent = Readonly<{ id: number; message: string }>;

export function boundedNumber(value: number, previous: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : previous;
}

export function appendStudioEvent(events: readonly StudioEvent[], message: string): StudioEvent[] {
  return [...events.slice(-11), { id: (events.at(-1)?.id ?? 0) + 1, message }];
}
