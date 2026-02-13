import type WebSocket from "ws";
import type { ChallengePayload, NeonResponse, SpeakTextResponse, VesselConfig } from "./types";
import { TransmissionReconstructor } from "./transmission";
import { InMemoryTransmissionHistory } from "./transmission-history";
import {
  KeypadChallengeHandler,
  MathChallengeHandler,
  KnowledgeArchiveHandler,
  TransmissionVerificationHandler,
  SpeakChallengeHandler,
  getCrewTopicFromSentence,
} from "./challenges";
import { isCrewManifestPrompt } from "./crew-manifest-prompt";

/**
 * Orchestrates NEON authentication: reconstructs transmissions,
 * detects challenge type, and delegates to the appropriate handler.
 */
export class NeonProtocol {
  private readonly reconstructor: TransmissionReconstructor;
  private readonly transmissionHistory: InMemoryTransmissionHistory;
  private readonly keypadHandler: KeypadChallengeHandler;
  private readonly mathHandler: MathChallengeHandler;
  private readonly knowledgeArchiveHandler: KnowledgeArchiveHandler;
  private readonly verificationHandler: TransmissionVerificationHandler;
  private readonly speakHandler: SpeakChallengeHandler;

  constructor(private readonly config: VesselConfig) {
    this.reconstructor = new TransmissionReconstructor();
    this.transmissionHistory = new InMemoryTransmissionHistory();
    this.keypadHandler = new KeypadChallengeHandler(config);
    this.mathHandler = new MathChallengeHandler();
    this.knowledgeArchiveHandler = new KnowledgeArchiveHandler();
    this.verificationHandler = new TransmissionVerificationHandler(
      this.transmissionHistory
    );
    this.speakHandler = new SpeakChallengeHandler(config);
  }

  async handleMessage(ws: WebSocket, raw: string): Promise<void> {
    const data = JSON.parse(raw) as ChallengePayload;

    if (data.type !== "challenge" || !Array.isArray(data.message)) {
      return;
    }

    const payload = data as ChallengePayload;
    const sentence = this.reconstructor.reconstruct(payload.message);
    console.log("Reconstructed sentence: 🔍", sentence);

    const response = await this.buildResponse(sentence);
    if (response) {
      this.recordCrewTransmissionIfNeeded(sentence, response);
      this.send(ws, response);
    }
  }

  private recordCrewTransmissionIfNeeded(
    sentence: string,
    response: NeonResponse
  ): void {
    if (response.type !== "speak_text") return;
    if (!isCrewManifestPrompt(sentence)) return;
    const topic = getCrewTopicFromSentence(sentence);
    if (topic) {
      this.transmissionHistory.record(topic, (response as SpeakTextResponse).text);
    }
  }

  private async buildResponse(sentence: string): Promise<NeonResponse | null> {
    // (a) Signal handshake: frequency or authorization code → enter_digits
    if (this.keypadHandler.canHandle(sentence)) {
      const response = this.keypadHandler.buildResponse(sentence);
      if (
        response &&
        (response.digits !== "" || /pound\s+key/i.test(sentence))
      ) {
        return response;
      }
    }

    // (b) Computational: calculate Math.floor(...) → enter_digits
    if (this.mathHandler.canHandle(sentence)) {
      const response = this.mathHandler.buildResponse(sentence);
      if (response) return response;
    }

    // (c) Knowledge archive: Nth word for <title> → speak_text (async)
    if (this.knowledgeArchiveHandler.canHandle(sentence)) {
      const response = await this.knowledgeArchiveHandler.buildResponse(
        sentence
      );
      if (response) return response;
    }

    // (e) Transmission verification: Nth word of earlier transmission → speak_text
    if (this.verificationHandler.canHandle(sentence)) {
      const response = this.verificationHandler.buildResponse(sentence);
      if (response) return response;
    }

    // (d) Crew manifest / general speak → speak_text
    if (this.speakHandler.canHandle(sentence)) {
      return this.speakHandler.buildResponse(sentence);
    }

    return null;
  }

  private send(ws: WebSocket, payload: NeonResponse): void {
    console.log("Sending response: 📤", JSON.stringify(payload));
    ws.send(JSON.stringify(payload));
  }
}
