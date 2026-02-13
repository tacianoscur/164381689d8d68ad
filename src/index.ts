import WebSocket from "ws";
import { handleMessage } from "./protocol";

const URL = "wss://neonhealth.software/agent-puzzle/challenge";

function connect() {
  const ws = new WebSocket(URL);

  ws.on("open", () => {
    console.log("Connected to NEON... 🚀");
  });

  ws.on("message", async (data) => {
    await handleMessage(ws, data.toString());
  });

  ws.on("close", () => {
    console.log("Connection closed. Exiting... 🔚");
    process.exit(0);
  });

  ws.on("error", (err) => {
    console.error("Socket error: 🚨", err);
    process.exit(1);
  });
}

connect();
