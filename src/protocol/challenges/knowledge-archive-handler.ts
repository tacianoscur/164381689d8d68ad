import type { SpeakTextResponse } from "../types";

const WIKI_SUMMARY_URL = "https://en.wikipedia.org/api/rest_v1/page/summary";

type WikiSummaryResponse = {
  extract?: string;
};

/**
 * Handles knowledge archive checkpoints: "the Nth word in the knowledge
 * archive entry for <title>". Fetches Wikipedia summary and returns the Nth word.
 */
export class KnowledgeArchiveHandler {
  canHandle(sentence: string): boolean {
    const hasKnowledgeArchive =
      /knowledge\s+archive|\d+(?:st|nd|rd|th)\s+word/i.test(sentence);
    const hasTitleRef =
      /(?:entry\s+summary\s+for|entry\s+for|for)\s+['"]?[\w\s_()]+['"]?/i.test(
        sentence
      );
    return hasKnowledgeArchive && hasTitleRef;
  }

  async buildResponse(sentence: string): Promise<SpeakTextResponse | null> {
    const { ordinal, title } = this.parsePrompt(sentence);
    if (ordinal === null || !title) {
      return null;
    }

    const text = await this.fetchSummary(title);
    if (!text) {
      return null;
    }

    // Get the Nth word from the summary
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const index = ordinal - 1;
    const word = index >= 0 && index < words.length ? words[index] : "";

    if (!word) {
      return null;
    }

    return { type: "speak_text", text: word || "" };
  }

  private parsePrompt(sentence: string): {
    ordinal: number | null;
    title: string;
  } {
    const ordinalMatch = sentence.match(
      /(?:the\s+)?(\d+)(?:st|nd|rd|th)?\s+word/i
    );
    const ordinal = ordinalMatch ? parseInt(ordinalMatch[1], 10) : null;

    const titleMatch = sentence.match(
      /(?:entry\s+summary\s+for|entry\s+for|for)\s+['"]?([A-Za-z0-9_\s()]+)['"]?/i
    );
    const title = titleMatch ? titleMatch[1].trim().replace(/\s+/g, "_") : "";

    return { ordinal, title };
  }

  private async fetchSummary(title: string): Promise<string> {
    const url = `${WIKI_SUMMARY_URL}/${encodeURIComponent(title)}`;
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "NEON-CoPilot/1.0 (https://neonhealth.software)",
        },
      });

      if (!res.ok) return "";
      const data = (await res.json()) as WikiSummaryResponse;
      return data.extract ?? "";
    } catch {
      console.error(`Failed to fetch summary for ${title}`);
      return "";
    }
  }
}
