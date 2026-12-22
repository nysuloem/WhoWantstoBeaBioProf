# Who Wants to Be a Biology Prof?

An original live multiplayer biology trivia game for the UTSC Biology Winter Expo. One synchronized game on three separate screens.

## Run locally

Requires Node.js 20+.

```sh
npm ci
HOST_PIN=choose-a-private-pin npm start
```

Open http://localhost:3000/host for the host, /stage for the projection display, and /play for the mobile contestant interface. On a local network use the host computer's actual LAN address on stage, so the QR encodes an address phones can reach. For public deployment use HTTPS, set PUBLIC_URL to the public origin, HOST_PIN to a strong private PIN, and DATA_DIR to a mounted persistent volume. Without HOST_PIN the local demo PIN is `demo`; do not expose that configuration publicly.

Optional: set OPENAI_API_KEY and OPENAI_MODEL (default gpt-4o-mini) as private environment variables, then select Generate 21 fresh questions in the host console. Never put the key in GitHub or a browser. The generated candidate bank is persisted and checked against the seed bank and retired-question history. Questions should be reviewed by the host for accuracy; exact normalized duplicates and some paraphrases/fact duplicates are rejected, but model-generated semantic duplicates cannot be guaranteed absent. Questions never intentionally reuse a retired question record. No fallback to repeated questions: if a level is out of fresh material, the game pauses with an error until replenished.

## Game flow

The host presents the question, reveals choices, submits their own answer without being shown the key, locks all answers and reveals the answer. The stage QR remains present. New players join the NEXT question, even in the middle of an academic cycle. Each contestant answers independently, and a wrong or missed answer dismisses them. Reapply starts a fresh journey at High School in the next cycle. Lifelines are personal and once per journey: 50:50 removes two wrong options, Plagiarize copies and locks the professor's submitted answer, and Survey shows a continually updated aggregate of other active contestants' submitted answers. Winners of the final question receive an optional signed, printable commemorative appointment contract on their phone and a stage celebration.

## Persistence and privacy

Question history and AI additions persist in DATA_DIR (keep the same mounted directory between deployments). Sessions, portraits, signatures, and the current game are in memory and disappear on server restart. The stage intentionally displays consenting players' names and optional portraits. No selfie or signature is sent to OpenAI. Host portrait may be uploaded from the host console. The stage uses original artwork and the interface is independent of the TV show. A single server instance is necessary for this version.

## Tests

```sh
npm test
```

### Stage sound

Click Enable sound on the stage once (browser autoplay restrictions). Original synthesized anticipation music plays during the question introduction; the suspense pulse loops during open answers, stopping when locked. Sound can be muted from the same control. No original television audio is included.
