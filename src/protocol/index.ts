import type WebSocket from "ws";
import { vesselConfig } from "../config";
import { NeonProtocol } from "./neon-protocol";

export type { NeonResponse, VesselConfig } from "./types";
export { NeonProtocol } from "./neon-protocol";
export { TransmissionReconstructor } from "./transmission";
export {
  KeypadChallengeHandler,
  MathChallengeHandler,
  KnowledgeArchiveHandler,
  TransmissionVerificationHandler,
  getCrewTopicFromSentence,
  SpeakChallengeHandler,
} from "./challenges";
export { InMemoryTransmissionHistory } from "./transmission-history";

const protocol = new NeonProtocol(vesselConfig);

export async function handleMessage(ws: WebSocket, raw: string): Promise<void> {
  await protocol.handleMessage(ws, raw);
}
