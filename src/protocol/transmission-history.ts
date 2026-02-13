import type { TransmissionHistory } from "./types";

export class InMemoryTransmissionHistory implements TransmissionHistory {
  private readonly store = new Map<string, string>();

  record(topic: string, text: string): void {
    this.store.set(topic, text);
  }

  get(topic: string): string | undefined {
    return this.store.get(topic);
  }
}
