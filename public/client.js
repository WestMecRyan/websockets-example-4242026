const ws = new WebSocket(`ws://${location.host}`);

const name = prompt('Enter your name:') || 'Player';

const hangmanEl = document.getElementById('hangman');
const wordEl = document.getElementById('word');
const guessedEl = document.getElementById('guessed');
const statusEl = document.getElementById('status');
const playersEl = document.getElementById('players');
const controlsEl = document.getElementById('controls');

const STAGES = [
  `
  +---+
  |   |
      |
      |
      |
      |
=========`,
  `
  +---+
  |   |
  O   |
      |
      |
      |
=========`,
  `
  +---+
  |   |
  O   |
  |   |
      |
      |
=========`,
  `
  +---+
  |   |
  O   |
 /|   |
      |
      |
=========`,
  `
  +---+
  |   |
  O   |
 /|\\  |
      |
      |
=========`,
  `
  +---+
  |   |
  O   |
 /|\\  |
 /    |
      |
=========`,
  `
  +---+
  |   |
  O   |
 /|\\  |
 / \\  |
      |
=========`
];

ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'join', name }));
};

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.type === 'state') {
    render(msg.payload);
  } else if (msg.type === 'error') {
    statusEl.textContent = msg.message;
  }
};

ws.onclose = () => {
  statusEl.textContent = 'Disconnected from server. Please refresh.';
  controlsEl.innerHTML = '';
};

function render(state) {
  hangmanEl.textContent = STAGES[Math.min(state.wrongGuesses, STAGES.length - 1)];

  wordEl.textContent = state.maskedWord.split('').join(' ');

  guessedEl.textContent = state.guessed.length
    ? 'Guessed: ' + state.guessed.join(', ')
    : 'No guesses yet';

  playersEl.textContent = 'Players: ' + (state.players.join(', ') || 'none');

  if (state.status === 'waiting') {
    statusEl.textContent = 'Waiting for a player to join...';
  } else if (state.status === 'playing') {
    statusEl.textContent = `Wrong: ${state.wrongGuesses} / ${state.maxWrong}`;
  } else if (state.status === 'won') {
    statusEl.textContent = 'You won! Great job!';
  } else if (state.status === 'lost') {
    statusEl.textContent = `Game over! The word was: ${state.word}`;
  }

  controlsEl.innerHTML = '';

  if (state.status === 'playing') {
    for (let i = 0; i < 26; i++) {
      const letter = String.fromCharCode(97 + i);
      const btn = document.createElement('button');
      btn.textContent = letter.toUpperCase();
      btn.disabled = state.guessed.includes(letter);
      btn.onclick = () => {
        btn.disabled = true;
        ws.send(JSON.stringify({ type: 'guess', letter }));
      };
      controlsEl.appendChild(btn);
    }
  }

  if (state.status === 'won' || state.status === 'lost') {
    const resetBtn = document.createElement('button');
    resetBtn.id = 'reset-btn';
    resetBtn.textContent = 'Play Again';
    resetBtn.onclick = () => ws.send(JSON.stringify({ type: 'reset' }));
    controlsEl.appendChild(resetBtn);
  }
}
