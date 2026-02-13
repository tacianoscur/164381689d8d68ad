import type WebSocket from "ws";
import type { ChallengePayload, NeonResponse, VesselConfig } from "./types";
import { TransmissionReconstructor } from "./transmission";
import { KeypadChallengeHandler, SpeakChallengeHandler } from "./challenges";

/**
 * Orchestrates NEON authentication: reconstructs transmissions,
 * detects challenge type, and delegates to the appropriate handler.
 */
export class NeonProtocol {
  private readonly reconstructor: TransmissionReconstructor;
  private readonly keypadHandler: KeypadChallengeHandler;
  private readonly speakHandler: SpeakChallengeHandler;

  constructor(private readonly config: VesselConfig) {
    this.reconstructor = new TransmissionReconstructor();
    this.keypadHandler = new KeypadChallengeHandler(config);
    this.speakHandler = new SpeakChallengeHandler(config);
  }

  handleMessage(ws: WebSocket, raw: string): void {
    const data = JSON.parse(raw) as ChallengePayload;

    // console.log("Received message: 📨", raw);

    if (data.type !== "challenge" || !Array.isArray(data.message)) {
      return;
    }

    const payload = data as ChallengePayload;
    const sentence = this.reconstructor.reconstruct(payload.message);
    console.log("Reconstructed sentence: 🔍", sentence);

    const response = this.buildResponse(sentence);
    if (response) {
      this.send(ws, response);
    }
  }

  private buildResponse(sentence: string): NeonResponse | null {
    if (this.keypadHandler.canHandle(sentence)) {
      const response = this.keypadHandler.buildResponse(sentence);
      if (response && (response.digits !== "" || /pound\s+key/i.test(sentence))) {
        return response;
      }
    }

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
