import type { AnySnapshot, PlayerSnapshot, Unsubscribe } from '../types';

type Subscriber = (s: AnySnapshot) => void;

export class PlayerStore {
  private snapshot: AnySnapshot;
  private subs = new Map<Subscriber, string[] | undefined>();

  constructor(initial: PlayerSnapshot) {
    this.snapshot = initial;
  }

  getState(): AnySnapshot {
    return this.snapshot;
  }

  setState(next: AnySnapshot) {
    const prev = this.snapshot;
    this.snapshot = next;
    for (const [cb, keys] of this.subs) {
      if (!keys || keys.length === 0) {
        cb(this.snapshot);
      } else {
        let changed = false;
        for (const k of keys) {
          if ((prev as any)[k] !== (next as any)[k]) { changed = true; break; }
        }
        if (changed) cb(this.snapshot);
      }
    }
  }

  update(patch: Partial<AnySnapshot>) {
    this.setState({ ...this.snapshot, ...patch });
  }

  subscribe(cb: Subscriber, keys?: string[]): Unsubscribe {
    this.subs.set(cb, keys);
    cb(this.snapshot);
    return () => { this.subs.delete(cb); };
  }
}
