# CLAUDE.md — WebSocket Hangman Implementation Primer

## Project Goal
Build a minimal multiplayer Hangman game to teach WebSockets to high school JavaScript students. Prioritize clarity over cleverness — every architectural decision should be explainable to a student.

---

## Environment
- **Platform:** GitHub Codespaces
- **Runtime:** Node.js (built into Codespaces)
- **Dependencies:** `ws` package only (server-side)
- **Client:** Browser-native WebSocket API — no libraries, no bundler
- **Port:** Default to `3000`. Codespaces will auto-forward it.

---

## File Structure — Do Not Deviate

```
project/
├── CLAUDE.md
├── package.json
├── server.js
└── public/
    ├── index.html
    └── client.js
```

No subdirectories. No build step. No TypeScript. Students should be able to read every file without tooling.

---

## Package.json

```json
{
  "name": "ws-hangman",
  "version": "1.0.0",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "ws": "^8.0.0"
  }
}
```

---

## server.js — Requirements

### What it must do
- Serve `public/` as static files using Node's built-in `http` module (no Express)
- Upgrade HTTP connections to WebSocket using the `ws` package
- Own all game state — clients are dumb terminals
- Broadcast updated game state to ALL connected clients after every valid action

### Game state shape
```js
const gameState = {
  word: '',           // the secret word (never sent to clients)
  guessed: [],        // letters guessed so far
  wrongGuesses: 0,    // count of incorrect guesses
  maxWrong: 6,
  status: 'waiting',  // 'waiting' | 'playing' | 'won' | 'lost'
  players: []         // list of connected player names
};
```

### Message protocol — JSON only
All messages in both directions are `JSON.stringify`/`JSON.parse`. No raw strings.

**Client → Server messages:**
```js
{ type: 'join',  name: 'playerName' }
{ type: 'guess', letter: 'a' }
{ type: 'reset' }
```

**Server → Client (broadcast) messages:**
```js
{ type: 'state', payload: { maskedWord, guessed, wrongGuesses, maxWrong, status, players } }
{ type: 'error', message: 'Already guessed that letter' }
```

### Key implementation rules
- `maskedWord` is the word with unguessed letters replaced by `_`. Compute it before sending. Never send the raw `word`.
- Broadcast to all clients using `wss.clients.forEach(client => client.send(...))`
- Handle `ws.on('close')` — remove the player from `gameState.players` and broadcast
- Word list: hardcode 10-15 words in an array. No file I/O needed.

### Static file serving
Serve `public/index.html` for `/` and `public/client.js` for `/client.js`. Use `fs.readFileSync` and set correct `Content-Type` headers. Keep it under 20 lines.

---

## public/client.js — Requirements

### Connection
```js
const ws = new WebSocket(`ws://${location.host}`);
```

### What it must do
- Prompt for player name on load, send `join` message
- Render masked word, wrong guess count, and guessed letters from every `state` message
- Send `guess` messages when a letter button is clicked
- Disable guessed letter buttons immediately on click
- Show win/lose state and a reset button

### Key implementation rules
- All game logic lives on the server. Client only renders what it receives.
- Use `ws.onmessage`, `ws.onopen`, `ws.onclose` — no libraries
- Parse every incoming message with `JSON.parse(event.data)`
- The alphabet buttons (A-Z) should be generated dynamically in JS, not hardcoded in HTML

---

## public/index.html — Requirements

- Minimal semantic HTML — a `div` for game display, a `div` for controls
- Load `client.js` as a `<script type="module">` at bottom of body
- No CSS frameworks. Basic inline styles or a `<style>` block is fine.
- ASCII hangman drawing is acceptable — no image assets needed

---

## Pedagogy Notes (for teacher reference)

### The moment that lands
After the single-player version works, open a second browser tab. Show that both tabs update simultaneously when one player guesses. That's the WebSocket concept crystallizing.

### What to emphasize in code review
1. `wss.clients` — why state must live on the server when multiple clients exist
2. The JSON message protocol — this is the same pattern used in production (Slack, Figma, etc.)
3. `ws.on('close')` — real apps must handle disconnection gracefully

### Common student mistakes to anticipate
- Trying to store game state in `client.js` (breaks multiplayer)
- Forgetting `JSON.parse` on incoming messages (crashes silently)
- Using `ws.send` inside a route instead of broadcasting to `wss.clients`
- Not checking `client.readyState === WebSocket.OPEN` before sending in broadcast loop

---

## What NOT to build
- No authentication
- No rooms / multiple concurrent games
- No reconnection logic
- No Socket.io
- No React or any frontend framework
- No database or file persistence
- No HTTPS (Codespaces handles TLS at the proxy layer)

If a feature isn't in this spec, don't add it. The goal is the minimum surface area that makes WebSockets legible.

---

## Done Criteria
- [ ] `npm start` runs without errors
- [ ] Two browser tabs can play the same game simultaneously
- [ ] State updates appear in both tabs within ~100ms of a guess
- [ ] Disconnecting a tab removes that player from the player list
- [ ] Game can be reset without restarting the server
