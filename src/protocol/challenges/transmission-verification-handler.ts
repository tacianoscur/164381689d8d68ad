import type { SpeakTextResponse, TransmissionHistory } from "../types";

type CrewTopic =
  | "education"
  | "workExperience"
  | "skills"
  | "notableProjects"
  | "recentDeployment"
  | "reason"
  | "crew";

/**
 * Maps verification prompt wording to the topic key we use when recording.
 * Must match the topic we record when sending crew manifest responses.
 */
export function getCrewTopicFromSentence(sentence: string): CrewTopic | null {
  if (/education/i.test(sentence)) return "education";
  if (/work\s+experience|experience/i.test(sentence)) return "workExperience";
  if (/skills/i.test(sentence)) return "skills";
  if (/notable\s+projects|projects/i.test(sentence)) return "notableProjects";
  if (/recent\s+deployment|deployment/i.test(sentence))
    return "recentDeployment";
  if (/reason|granted\s+access|good\s+fit|mission/i.test(sentence))
    return "reason";
  if (/crew|manifest|resume|summary/i.test(sentence)) return "crew";
  return null;
}

/**
 * Handles transmission verification: NEON asks to recall the Nth word
 * from an earlier crew manifest transmission. Uses session history.
 */
export class TransmissionVerificationHandler {
  constructor(private readonly history: TransmissionHistory) {}

  canHandle(sentence: string): boolean {
    return (
      /transmission\s+verification|earlier\s+you\s+transmitted/i.test(
        sentence
      ) &&
      /\d+(?:st|nd|rd|th)?\s+word\s+of\s+(?:that\s+)?transmission/i.test(
        sentence
      )
    );
  }

  buildResponse(sentence: string): SpeakTextResponse | null {
    const ordinalMatch = sentence.match(
      /(?:the\s+)?(\d+)(?:st|nd|rd|th)?\s+word\s+of\s+(?:that\s+)?transmission/i
    );
    const ordinal = ordinalMatch ? parseInt(ordinalMatch[1], 10) : null;
    if (ordinal === null || ordinal < 1) return null;

    const topic = getCrewTopicFromSentence(sentence);
    const text = topic ? this.history.get(topic) : undefined;
    if (!text) return null;

    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const index = ordinal - 1;
    const word = index < words.length ? words[index] : "";

    return word ? { type: "speak_text", text: word } : null;
  }
}
