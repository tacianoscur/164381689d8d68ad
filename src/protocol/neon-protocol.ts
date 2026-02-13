import type WebSocket from "ws";
import type { ChallengePayload, NeonResponse, VesselConfig } from "./types";
import { TransmissionReconstructor } from "./transmission";
import {
  KeypadChallengeHandler,
  MathChallengeHandler,
  KnowledgeArchiveHandler,
  SpeakChallengeHandler,
} from "./challenges";

/**
 * Orchestrates NEON authentication: reconstructs transmissions,
 * detects challenge type, and delegates to the appropriate handler.
 */
export class NeonProtocol {
  private readonly reconstructor: TransmissionReconstructor;
  private readonly keypadHandler: KeypadChallengeHandler;
  private readonly mathHandler: MathChallengeHandler;
  private readonly knowledgeArchiveHandler: KnowledgeArchiveHandler;
  private readonly speakHandler: SpeakChallengeHandler;

  constructor(private readonly config: VesselConfig) {
    this.reconstructor = new TransmissionReconstructor();
    this.keypadHandler = new KeypadChallengeHandler(config);
    this.mathHandler = new MathChallengeHandler();
    this.knowledgeArchiveHandler = new KnowledgeArchiveHandler();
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
      this.send(ws, response);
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
