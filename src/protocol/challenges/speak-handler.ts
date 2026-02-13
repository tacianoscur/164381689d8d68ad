import type { SpeakTextResponse, VesselConfig } from "../types";
import { isCrewManifestPrompt } from "../crew-manifest-prompt";

const DEFAULT_SPEECH = "Vessel authorized. Crew manifest transmitted.";
const MAX_LENGTH = 256;
const CREW_SUMMARY_MIN = 100;
const CREW_SUMMARY_MAX = 250;

/**
 * Handles crew manifest and general speak/transmit checkpoints.
 * NEON crew manifest messages always start with "Crew manifest continued." or "Crew manifest required."
 */
export class SpeakChallengeHandler {
  constructor(private readonly config: VesselConfig) {}

  canHandle(sentence: string): boolean {
    if (this.isKeypadPrompt(sentence)) return false;
    return /\b(speak|transmit)\b/i.test(sentence);
  }

  buildResponse(sentence: string): SpeakTextResponse {
    const isCrew = isCrewManifestPrompt(sentence);
    const text = isCrew ? this.getCrewContent(sentence) : DEFAULT_SPEECH;

    const exactMatch = sentence.match(
      /exactly\s+(\d+)\s+(?:\w+\s+)*characters/i
    );
    if (exactMatch) {
      const n = Math.min(parseInt(exactMatch[1], 10), MAX_LENGTH);
      return {
        type: "speak_text",
        text: text.length > n ? text.slice(0, n) : text.padEnd(n, " "),
      };
    }

    const betweenMatch = sentence.match(
      /between\s+(\d+)\s+and\s+(\d+)\s+(?:\w+\s+)*characters/i
    );
    if (betweenMatch) {
      let min = parseInt(betweenMatch[1], 10);
      let max = Math.min(parseInt(betweenMatch[2], 10), MAX_LENGTH);
      if (isCrew) {
        min = Math.max(min, CREW_SUMMARY_MIN);
        max = Math.min(max, CREW_SUMMARY_MAX);
      }
      return {
        type: "speak_text",
        text: this.fitToLength(text, min, max),
      };
    }

    return {
      type: "speak_text",
      text: text.length > MAX_LENGTH ? text.slice(0, MAX_LENGTH) : text,
    };
  }

  private getCrewContent(sentence: string): string {
    const m = this.config.crewManifest;
    if (
      /recent\s+deployment|deployment/i.test(sentence) &&
      m.recentDeployment?.trim()
    )
      return m.recentDeployment.trim();

    if (
      /work\s+experience|experience/i.test(sentence) &&
      m.workExperience?.trim()
    )
      return m.workExperience.trim();

    if (/skills/i.test(sentence) && m.skills?.trim()) return m.skills.trim();

    if (
      /notable\s+projects|projects/i.test(sentence) &&
      m.notableProjects?.trim()
    )
      return m.notableProjects.trim();

    if (/education/i.test(sentence) && m.education?.trim())
      return m.education.trim();

    return m.education?.trim() ?? m.workExperience?.trim() ?? DEFAULT_SPEECH;
  }

  private isKeypadPrompt(sentence: string): boolean {
    return (
      /\b(press|enter|respond\s+on)\b/i.test(sentence) ||
      /frequency\s+\d+/i.test(sentence) ||
      /authorization\s+code/i.test(sentence)
    );
  }

  private fitToLength(text: string, min: number, max: number): string {
    if (text.length < min) return text.padEnd(min, " ");
    if (text.length > max) return text.slice(0, max);
    return text;
  }
}
