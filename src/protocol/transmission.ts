import type { WordFragment } from "./types";

export class TransmissionReconstructor {
  reconstruct(fragments: WordFragment[]): string {
    return fragments
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((f) => f.word)
      .join(" ");
  }
}
