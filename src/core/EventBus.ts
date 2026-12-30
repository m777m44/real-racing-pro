/** Minimal typed pub/sub bus used to decouple systems. */
export class EventBus {
  private readonly listeners = new Map<string, Set<(payload: unknown) => void>>();

  /** Registers a callback for an event. */
  on<T>(event: string, callback: (payload: T) => void): void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set<(payload: unknown) => void>();
      this.listeners.set(event, set);
    }
    set.add(callback as (payload: unknown) => void);
  }

  /** Removes a previously registered callback. */
  off<T>(event: string, callback: (payload: T) => void): void {
    this.listeners.get(event)?.delete(callback as (payload: unknown) => void);
  }

  /** Dispatches a payload to every subscriber of the event. */
  emit<T>(event: string, payload: T): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const callback of [...set]) {
      (callback as (payload: T) => void)(payload);
    }
  }

  /** Removes every subscriber (used on teardown). */
  clear(): void {
    this.listeners.clear();
  }
}
