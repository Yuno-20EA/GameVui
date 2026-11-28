export type HeroId = 'lexi' | 'veritus' | 'echo';

export type GameEvents = {
  'combat:hit': { readonly heroId: HeroId; readonly questionId: string };
  'combat:hurt': { readonly heroId: HeroId; readonly hpRemaining: number };
  'combat:victory': { readonly heroId: HeroId };
  'combat:defeat': { readonly heroId: HeroId };
  'map:selectHotspot': { readonly hotspotId: string };
  'scene:ready': { readonly sceneKey: string };
};

type Listener<K extends keyof GameEvents> = (payload: GameEvents[K]) => void;

/**
 * Strongly-typed EventBus bridging Phaser 4 scenes and React DOM overlays.
 */
export class TypedEventBus {
  private readonly listeners = new Map<keyof GameEvents, Set<(payload: unknown) => void>>();

  public on<K extends keyof GameEvents>(event: K, listener: Listener<K>): () => void {
    const existing = this.listeners.get(event) ?? new Set<(payload: unknown) => void>();
    const wrapped = (payload: unknown): void => {
      listener(payload as GameEvents[K]);
    };
    existing.add(wrapped);
    this.listeners.set(event, existing);

    return () => {
      existing.delete(wrapped);
    };
  }

  public emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    for (const fn of bucket) {
      fn(payload);
    }
  }
}

export const gameEventBus = new TypedEventBus();
