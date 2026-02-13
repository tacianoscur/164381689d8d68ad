import type { EnterDigitsResponse, VesselConfig } from "../types";

/**
 * Handles challenges where NEON asks to "press," "enter," or "respond on"
 * a frequency/value on the comm panel keypad. Appends # when "followed by the pound key."
 */
export class KeypadChallengeHandler {
  constructor(private readonly config: VesselConfig) {}

  canHandle(sentence: string): boolean {
    return (
      /\b(press|enter|respond\s+on)\b/i.test(sentence) ||
      /frequency\s+\d+/i.test(sentence) ||
      /authorization\s+code/i.test(sentence)
    );
  }

  buildResponse(sentence: string): EnterDigitsResponse | null {
    const withPound = /pound\s+key/i.test(sentence);

    if (/authorization\s+code/i.test(sentence)) {
      const code = this.config.authorizationCode;
      const digits = code ? `${code}${withPound ? "#" : ""}` : withPound ? "#" : "";
      return { type: "enter_digits", digits };
    }

    const frequencyMatch = sentence.match(/frequency\s+(\d+)/i);
    if (frequencyMatch) {
      let digits = frequencyMatch[1];
      if (withPound) digits += "#";
      return { type: "enter_digits", digits };
    }

    if (withPound) {
      return { type: "enter_digits", digits: "#" };
    }

    return null;
  }
}
