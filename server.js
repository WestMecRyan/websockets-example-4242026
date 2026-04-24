const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const WORDS = [
  'javascript', 'websocket', 'hangman', 'browser', 'server',
  'protocol', 'network', 'function', 'variable', 'keyboard',
  'program', 'internet', 'database', 'terminal', 'command'
];

const gameState = {
  word: '',
  guessed: [],
  wrongGuesses: 0,
  maxWrong: 6,
  status: 'waiting',
  players: []
};

function getMaskedWord() {
  return gameState.word.split('').map(l => gameState.guessed.includes(l) ? l : '_').join('');
}

function getPublicState() {
  const payload = {
    maskedWord: getMaskedWord(),
    guessed: gameState.guessed,
    wrongGuesses: gameState.wrongGuesses,
    maxWrong: gameState.maxWrong,
    status: gameState.status,
    players: gameState.players
  };
  if (gameState.status === 'lost') {
    payload.word = gameState.word;
  }
  return payload;
}

function broadcast(msg) {
  const data = JSON.stringify(msg);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

function broadcastState() {
  broadcast({ type: 'state', payload: getPublicState() });
}

function startGame() {
  gameState.word = WORDS[Math.floor(Math.random() * WORDS.length)];
  gameState.guessed = [];
  gameState.wrongGuesses = 0;
  gameState.status = 'playing';
}

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
  } else if (req.url === '/client.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript' });
    res.end(fs.readFileSync(path.join(__dirname, 'public', 'client.js')));
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.send(JSON.stringify({ type: 'state', payload: getPublicState() }));

  ws.on('message', (data) => {
    const msg = JSON.parse(data);

    if (msg.type === 'join') {
      ws.playerName = msg.name;
      gameState.players.push(msg.name);
      if (gameState.status === 'waiting') {
        startGame();
      }
      broadcastState();

    } else if (msg.type === 'guess') {
      if (gameState.status !== 'playing') return;

      const letter = msg.letter.toLowerCase();
      if (gameState.guessed.includes(letter)) {
        ws.send(JSON.stringify({ type: 'error', message: 'Already guessed that letter' }));
        return;
      }

      gameState.guessed.push(letter);
      if (!gameState.word.includes(letter)) {
        gameState.wrongGuesses++;
      }

      if (!getMaskedWord().includes('_')) {
        gameState.status = 'won';
      } else if (gameState.wrongGuesses >= gameState.maxWrong) {
        gameState.status = 'lost';
      }

      broadcastState();

    } else if (msg.type === 'reset') {
      gameState.guessed = [];
      gameState.wrongGuesses = 0;
      if (gameState.players.length > 0) {
        startGame();
      } else {
        gameState.status = 'waiting';
      }
      broadcastState();
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    if (ws.playerName) {
      gameState.players = gameState.players.filter(p => p !== ws.playerName);
      if (gameState.players.length === 0) {
        gameState.status = 'waiting';
        gameState.word = '';
        gameState.guessed = [];
        gameState.wrongGuesses = 0;
      }
      broadcastState();
    }
  });
});

server.listen(3000, () => console.log('Server running on http://localhost:3000'));
