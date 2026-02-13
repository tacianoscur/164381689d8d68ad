import WebSocket from "ws";

type EnterDigitsResponse = {
  type: "enter_digits";
  digits: string;
};

type SpeakTextResponse = {
  type: "speak_text";
  text: string;
};

type NeonResponse = EnterDigitsResponse | SpeakTextResponse;

type WordFragment = {
  word: string;
  timestamp: number;
};

function reconstructMessage(words: WordFragment[]): string {
  return words
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((w) => w.word)
    .join(" ");
}

export function handleMessage(ws: WebSocket, raw: string) {
  const data = JSON.parse(raw);

  console.log("Received message: 📨", JSON.stringify(data));

  if (data.type === "challenge") {
    const sentence = reconstructMessage(data.message);
    console.log("Reconstructed sentence: 🔍", sentence);

    // "Respond on frequency X" / keypad: first number in message is our answer
    const frequencyMatch = sentence.match(/frequency\s+(\d+)/i);
    if (frequencyMatch) {
      const firstNumber = frequencyMatch[1];
      const payload = {
        type: "enter_digits",
        digits: firstNumber,
      } as NeonResponse;

      console.log("Sending response: 📤", JSON.stringify(payload));
      ws.send(JSON.stringify(payload));
    }
  }
}
