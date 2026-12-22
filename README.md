# Who Wants to Be a Biology Prof?

An original live multiplayer biology trivia game for the UTSC Biology Winter Expo. One synchronized game on three separate screens.

## Run locally

Requires Node.js 20+.

```sh
npm ci
HOST_PIN=choose-a-private-pin npm start
```

Open http://localhost:3000/host for the host, /stage for the projection display, and /play for the mobile contestant interface. On a local network use the host computer's actual LAN address on stage, so the QR encodes an address phones can reach. For public deployment use HTTPS, set PUBLIC_URL to the public origin, HOST_PIN to a strong private PIN, and DATA_DIR to a mounted persistent volume. Without HOST_PIN the local demo PIN is `demo`; do not expose that configuration publicly. If OPENAI_API_KEY is set, a private HOST_PIN other than demo is required to sign in and prevent public API abuse.

Optional: set OPENAI_API_KEY and OPENAI_MODEL (default gpt-6.2-sol) as private environment variables, then select Generate 21 fresh questions in the host console. Never put the key in GitHub or a browser. The generated candidate bank is persisted and checked against the seed bank and retired-question history. Questions should be reviewed by the host for accuracy; exact normalized duplicates and some paraphrases/fact duplicates are rejected, but model-generated semantic duplicates cannot be guaranteed absent. Questions never intentionally reuse a retired question record. No fallback to repeated questions: if a level is out of fresh material, the game pauses with an error until replenished.

## Game flow

The host presents the question, which is read aloud by the AI host on the authorized stage display. The 30-second server timer starts only when playback ends. Contestants and the professor submit independently during that window; the server automatically locks answers at zero, then the host reveals the answer. A manual timer-start/early-lock control is available on the host console for contingencies. The stage QR remains present. New players join the NEXT question, even in the middle of an academic cycle. Each contestant answers independently, and a wrong or missed answer dismisses them. Reapply starts a fresh journey at High School in the next cycle. Lifelines are personal and once per journey: 50:50 removes two wrong options, Plagiarize copies and locks the professor's submitted answer, and Survey shows a continually updated aggregate of other active contestants' submitted answers. Winners of the final question receive an optional signed, printable commemorative appointment contract on their phone and a stage celebration.

## Persistence and privacy

Question history and AI additions persist in DATA_DIR (keep the same mounted directory between deployments). Sessions, portraits, signatures, and the current game are in memory and disappear on server restart. The stage intentionally displays consenting players' names and optional portraits. No selfie or signature is sent to OpenAI. Host portrait may be uploaded from the host console. The stage uses original artwork and the interface is independent of the TV show. A single server instance is necessary for this version.

## Tests

```sh
npm test
```

### Stage sound

Sign in to the host console, open the stage in the same browser, then click Enable audio once (browser autoplay restrictions). Original synthesized anticipation and suspense music play during introduction and answering. The same OPENAI_API_KEY is used by the server for question generation (Responses API, OPENAI_MODEL default gpt-6.2-sol) and AI narration (Realtime API, OPENAI_VOICE_MODEL default gpt-realtime-2.1-mini, OPENAI_VOICE default cedar). The audio omits the answer key. If AI voice generation fails or no API key is present, the stage tries the device’s speech synthesis. The host can start the 30-second timer manually if narration is unavailable. No original TV audio or artwork is included. The stage labels the AI host.
