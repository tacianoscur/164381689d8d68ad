# NEON Co-pilot

Co-pilot client for the NEON authentication puzzle. Connects to NEON over WebSocket, reconstructs fragmented transmissions, and passes the multi-checkpoint sequence (keypad, math, knowledge archive, crew manifest, transmission verification).

## How to run

**Prerequisites:** Node.js (see `.nvmrc` if using nvm), `npm install`

```bash
npm run connect-neon-vessel
```

**Configuration:** Edit `src/config.ts` before running if you want to change your crew information:

- **`authorizationCode`** — The Vessel authorization code
- **`crewManifest`** — Resume content: `education`, `workExperience`, `skills`, `notableProjects`, `recentDeployment`. The co-pilot uses this to answer crew manifest prompts and to recall the exact text sent when verification asks for the Nth word of a prior transmission.

---

## Architecture

1. **Connection** (`src/index.ts`) — Opens a WebSocket to `wss://neonhealth.software/agent-puzzle/challenge`, parses incoming messages as JSON, and delegates to the protocol.
2. **Protocol** (`src/protocol/`) — Reconstructs the sentence from timestamped word fragments, then runs handlers in a fixed order until one returns a response.
3. **Handlers** (`src/protocol/challenges/`) — Each checkpoint type has a dedicated handler that decides “can I handle this?” and “what response do I send?”.

**Checkpoint order (and handler):**

| Order | Checkpoint                | Handler                         | Response type  |
| ----- | ------------------------- | ------------------------------- | -------------- |
| (a)   | Signal / vessel ID        | KeypadChallengeHandler          | `enter_digits` |
| (b)   | Computational (math)      | MathChallengeHandler            | `enter_digits` |
| (c)   | Knowledge archive         | KnowledgeArchiveHandler         | `speak_text`   |
| (e)   | Transmission verification | TransmissionVerificationHandler | `speak_text`   |
| (d)   | Crew manifest             | SpeakChallengeHandler           | `speak_text`   |

Transmission verification runs _before_ the general speak handler so “Speak the Nth word of that transmission” is answered from session history, not from crew content.

---

## Key decisions

### 1. **Reconstruct first, then route**

NEON sends challenges as `{ type: "challenge", message: [ { word, timestamp }, ... ] }`. We sort by `timestamp`, join `word`s into one sentence, then run handlers on that single string. All handler logic is sentence-based; no handler sees raw fragments.

### 2. **Handler-based protocol (OOP)**

Each checkpoint type is a separate class with `canHandle(sentence)` and `buildResponse(sentence)`. The protocol only orchestrates: it doesn’t know prompt wording. Adding a new checkpoint = add a handler and plug it into the order in `NeonProtocol.buildResponse()`.

### 3. **Crew manifest = “Crew manifest continued.” / “required.”**

NEON crew manifest prompts always start with `Crew manifest continued.` or `Crew manifest required.` We use that prefix (`src/protocol/crew-manifest-prompt.ts`) to:

- Decide when to use crew content and length rules in `SpeakChallengeHandler`.
- Decide when to record a `speak_text` in session history for transmission verification.

So we only record and only treat as “crew” the prompts that are actually crew manifest, not every “speak”/“transmit” message.

### 4. **Transmission verification = session memory**

The last checkpoint asks for “the Nth word of that transmission” (e.g. of the earlier education summary). We keep an in-memory `TransmissionHistory` (topic → last text sent). Whenever we send a `speak_text` for a crew manifest prompt, we store that exact text under a topic (education, skills, workExperience, etc.). The verification handler parses “Nth word” and “your crew member’s education” (or other topic), looks up the stored text, and returns the Nth word.

### 5. **Math: expression after colon when present**

Computational prompts often look like: “…followed by the pound key: **(**Math.floor(...) + ...) % N”. If we only parsed from `Math.floor`, we’d drop a leading `(` or trailing `% N`, so we first try “everything after the last colon” as the expression. If that substring is valid (allowed characters only), we use it; otherwise we fall back to the `Math.floor`-and-tail extraction. That way we support both “key: Math.floor(...)” and “key: (Math.floor(...) + ...) % N”.

### 6. **Knowledge archive: title can be in quotes and parentheses**

Prompts use titles like `'Europa_(moon)'` or `'Oort_cloud'`. We allow optional quotes and parentheses in the title regex so we capture the full Wikipedia page title (e.g. `Europa_(moon)`), and we pass that through to the Wikipedia REST API (`/page/summary/<title>`) so we get the correct summary and the correct Nth word.

### 7. **Config in one place**

`VesselConfig` in `src/config.ts` holds authorization code and crew manifest. It’s passed into the protocol and into handlers that need it (keypad for code, speak for crew content). No env vars or scattered constants; run once with your config for the whole session.
