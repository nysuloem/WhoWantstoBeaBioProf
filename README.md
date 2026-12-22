# Who Wants to Be a Biology Prof?

An original live multiplayer biology trivia game for the UTSC Biology Winter Expo. One synchronized game on three separate screens.

## Run locally

Requires Node.js 20+.

```sh
npm ci
HOST_PIN=choose-a-private-pin npm start
```

Open http://localhost:3000/stage for the projection display, /professor for Prof. Brown's personal answering interface (the old /host URL is an alias), and /play for the mobile contestant interface. On a local network use the host computer's actual LAN address on stage, so the QR encodes an address phones can reach. For public deployment use HTTPS, set PUBLIC_URL to the public origin, HOST_PIN to a strong private PIN, and DATA_DIR to a mounted persistent volume. Without HOST_PIN the local demo PIN is `demo`; do not expose that configuration publicly. If OPENAI_API_KEY is set, a private HOST_PIN other than demo is required to sign in and prevent public API abuse.

Optional: set OPENAI_API_KEY and OPENAI_MODEL (default gpt-6.2-sol) as private environment variables, the server automatically generates batches of 21 fresh questions when the AI-generated reserve becomes low during active play. Generated questions are prioritized; the curated seed bank is used as a fallback while generation is pending. Never put the key in GitHub or a browser. Undergrad, Thesis Student and Master’s use broad textbook biology, with a marked jump to specialist trivia at PhD Student. Previously generated early-level questions are excluded from selection but retained for duplicate checking; previously generated specialist levels and the retired-question history remain intact. The generated candidate bank is persisted and checked against the seed bank and retired-question history. AI questions may require accuracy review; exact normalized duplicates and some paraphrases/fact duplicates are rejected, but model-generated semantic duplicates cannot be guaranteed absent. Questions never intentionally reuse a retired question record. No fallback to repeated questions: if a level is out of fresh material, the game waits for replenishment rather than repeating a question.

## Game flow

The game runs itself, without a producer console. With no participating students it waits at Undergrad. The first student starts a six-second admission lobby, then the server presents the question. The authorized stage reads the question aloud. Playback completion starts the 30-second server timer; if the stage is absent or narration fails, a bounded reading-time fallback prevents the game from stalling. The server locks responses as soon as all active contestants and the professor have answered, or after 30 seconds if anyone has not. It reveals the correct answer after a brief pause and advances to the next academic level automatically. A winner celebration lasts a little longer before the next journey.

Students joining during a question are queued for the next question. A wrong or missing answer dismisses the student and reports their highest completed qualification: High School until the Undergrad Thesis Student question is answered correctly, Undergrad until the Master’s question is answered correctly, Master’s until the PhD Candidate question is answered correctly, and PhD thereafter. Reapplying enters the next available question at its current academic level with fresh lifelines. If nobody remains in the game, it resets to Undergrad. Winners get a commemorative appointment contract and can play again. Professor participation never starts the game or keeps it running; the professor can answer every question without being eliminated. Plagiarize copies the professor's submitted answer; 50:50 and Survey work as before.

Students can leave immediately using Leave game. If their browser stops polling, the server marks them disconnected after 30 seconds; they may rejoin. When no participating students remain, the server finishes any current answer reveal/celebration and returns to the Undergrad lobby. It does not consume any further questions while idle.

## Persistence and privacy

Question history and AI additions persist in DATA_DIR (keep the same mounted directory between deployments). The Railway volume mount is preferred over a mismatched DATA_DIR. Previously used answers and near-duplicates are screened out. Sessions, student portraits, signatures, and the current game are in memory and disappear on server restart. The previous optional stage portrait remains in DATA_DIR for backward compatibility; the stage now displays the supplied shared photo of both professors. The stage intentionally displays consenting players' names and optional portraits. No selfie or signature is sent to OpenAI.  The stage uses original artwork and the interface is independent of the TV show. A single server instance is necessary for this version.

## Tests

```sh
npm test
```

### Stage sound

Open /stage on the projection computer, Audio is enabled by default when the browser permits playback and the stage is authorized. After signing in once, refreshes reuse the existing session; the stage can also reuse a valid professor session in the same browser. If autoplay is blocked, click Enable audio once (or interact anywhere on the authorized stage). A new, unauthorized browser still requires the private Professor PIN once. On the professor’s phone, scan the same QR code as students, scroll below the student sign-in form, tap Join as Dr. Jason Brown, and enter the same host password (HOST_PIN). The direct /professor link also works. A stage authorization is distinct from the professor's answering session; only the active audio stage can signal that narration is complete. The supplied question music begins ten seconds before the question appears and continues softly beneath narration and answering; it stops when answers lock; the supplied reveal cue plays once when the correct answer is displayed. The original synthesized cue is a fallback. The same OPENAI_API_KEY is used by the server for question generation (Responses API, OPENAI_MODEL default gpt-6.2-sol) and AI narration (Realtime API, OPENAI_VOICE_MODEL default gpt-realtime-2.1-mini, OPENAI_VOICE default cedar). The audio omits the answer key. If AI voice generation fails or no API key is present, the stage tries the device’s speech synthesis. If the device voice is unavailable or the stage disconnects, the game advances automatically after a bounded reading window. The supplied audio and portrait are used in the original stage layout; the virtual host is labelled and narration remains AI-generated.

### Live stage pacing and audience size
- The stage reads the question first, then reveals and reads A, B, C and D in order. The answer deadline begins only after the last option is read. Each segment uses the AI host when available, with device voice as fallback; without a ready display the server uses estimated reveal timing.
- The results display shows each contestant's answer, correctness and lifelines used on that question, together with the professor's answer. At most 12 contestants appear per page; the results phase automatically extends so every page is shown before the game advances.
- Up to 1,000 active or queued students can be admitted; dismissed and disconnected students do not consume admission slots. This is a software limit, not a production load-test guarantee. Only the stage receives the contestant roster, and optional portraits are returned as individually cached images rather than repeated in state polling.
