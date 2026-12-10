type EventMap = Record<string, unknown>;

export class EventBus<T extends EventMap> {
  private listeners: { [K in keyof T]?: Array<(data: T[K]) => void> } = {};

  public on<K extends keyof T>(event: K, callback: (data: T[K]) => void): void {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event]?.push(callback);
  }

  public emit<K extends keyof T>(event: K, data: T[K]): void {
    this.listeners[event]?.forEach((callback) => callback(data));
  }

  public off<K extends keyof T>(event: K, callback: (data: T[K]) => void): void {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event]?.filter((cb) => cb !== callback);
  }
}

export type GameEvents = {
  'engine:ready': void;
  'render:frame': { delta: number };
  'physics:step': { delta: number };
};

export const eventBus = new EventBus<GameEvents>();