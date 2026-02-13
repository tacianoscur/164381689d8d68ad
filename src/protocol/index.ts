import type WebSocket from "ws";
import { vesselConfig } from "../config";
import { NeonProtocol } from "./neon-protocol";

export type { NeonResponse, VesselConfig } from "./types";
export { NeonProtocol } from "./neon-protocol";
export { TransmissionReconstructor } from "./transmission";
export { KeypadChallengeHandler, SpeakChallengeHandler } from "./challenges";

const protocol = new NeonProtocol(vesselConfig);

export function handleMessage(ws: WebSocket, raw: string): void {
  protocol.handleMessage(ws, raw);
}
