const PLAYER = "X";
const COMPUTER = "O";
const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const cells = Array.from(document.querySelectorAll(".cell"));
const statusText = document.querySelector("#statusText");
const newRoundButton = document.querySelector("#newRoundButton");
const resetScoreButton = document.querySelector("#resetScoreButton");
const playerFirstButton = document.querySelector("#playerFirstButton");
const computerFirstButton = document.querySelector("#computerFirstButton");
const playerScore = document.querySelector("#playerScore");
const computerScore = document.querySelector("#computerScore");
const tieScore = document.querySelector("#tieScore");

let board = Array(9).fill("");
let gameOver = false;
let inputLocked = false;
let playerStarts = true;
let roundToken = 0;
let scores = {
  player: 0,
  computer: 0,
  ties: 0,
};

function renderBoard() {
  cells.forEach((cell, index) => {
    const mark = board[index];
    cell.textContent = mark;
    cell.classList.toggle("x", mark === PLAYER);
    cell.classList.toggle("o", mark === COMPUTER);
    cell.classList.remove("win");
    cell.disabled = gameOver || inputLocked || Boolean(mark);
    cell.setAttribute("aria-label", `${cell.dataset.indexLabel || cell.getAttribute("aria-label")}${mark ? `, ${mark}` : ""}`);
  });
}

function renderScores() {
  playerScore.textContent = scores.player;
  computerScore.textContent = scores.computer;
  tieScore.textContent = scores.ties;
}

function setStartingPlayer(startsWithPlayer) {
  playerStarts = startsWithPlayer;
  playerFirstButton.classList.toggle("active", playerStarts);
  computerFirstButton.classList.toggle("active", !playerStarts);
  startRound();
}

function startRound() {
  roundToken += 1;
  board = Array(9).fill("");
  gameOver = false;
  inputLocked = !playerStarts;
  statusText.textContent = playerStarts ? "Your turn. Place an X." : "Computer is choosing a square.";
  renderBoard();

  if (!playerStarts) {
    const activeToken = roundToken;
    window.setTimeout(() => computerMove(activeToken), 350);
  }
}

function handleCellClick(event) {
  const index = Number(event.currentTarget.dataset.index);

  if (gameOver || inputLocked || board[index]) {
    return;
  }

  board[index] = PLAYER;
  renderBoard();

  if (finishIfNeeded()) {
    return;
  }

  statusText.textContent = "Computer is choosing a square.";
  inputLocked = true;
  renderBoard();
  const activeToken = roundToken;
  window.setTimeout(() => computerMove(activeToken), 420);
}

function computerMove(activeToken) {
  if (gameOver || activeToken !== roundToken) {
    return;
  }

  const bestMove = getBestMove(board);
  if (bestMove !== null) {
    board[bestMove] = COMPUTER;
  }

  renderBoard();

  if (!finishIfNeeded()) {
    inputLocked = false;
    renderBoard();
    statusText.textContent = "Your turn. Place an X.";
  }
}

function finishIfNeeded() {
  const result = getResult(board);

  if (!result) {
    return false;
  }

  gameOver = true;

  if (result.winner === PLAYER) {
    scores.player += 1;
    statusText.textContent = "You win this round.";
  } else if (result.winner === COMPUTER) {
    scores.computer += 1;
    statusText.textContent = "Computer wins this round.";
  } else {
    scores.ties += 1;
    statusText.textContent = "Tie game.";
  }

  if (result.line) {
    result.line.forEach((index) => cells[index].classList.add("win"));
  }

  renderScores();
  cells.forEach((cell) => {
    cell.disabled = true;
  });
  return true;
}

function getResult(currentBoard) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
      return { winner: currentBoard[a], line };
    }
  }

  if (currentBoard.every(Boolean)) {
    return { winner: "tie", line: null };
  }

  return null;
}

function getBestMove(currentBoard) {
  const availableMoves = getAvailableMoves(currentBoard);

  if (availableMoves.length === 0) {
    return null;
  }

  let bestScore = -Infinity;
  let move = availableMoves[0];

  for (const index of availableMoves) {
    currentBoard[index] = COMPUTER;
    const score = minimax(currentBoard, false, 0);
    currentBoard[index] = "";

    if (score > bestScore) {
      bestScore = score;
      move = index;
    }
  }

  return move;
}

function minimax(currentBoard, isComputerTurn, depth) {
  const result = getResult(currentBoard);

  if (result?.winner === COMPUTER) {
    return 10 - depth;
  }

  if (result?.winner === PLAYER) {
    return depth - 10;
  }

  if (result?.winner === "tie") {
    return 0;
  }

  const availableMoves = getAvailableMoves(currentBoard);

  if (isComputerTurn) {
    let bestScore = -Infinity;
    for (const index of availableMoves) {
      currentBoard[index] = COMPUTER;
      bestScore = Math.max(bestScore, minimax(currentBoard, false, depth + 1));
      currentBoard[index] = "";
    }
    return bestScore;
  }

  let bestScore = Infinity;
  for (const index of availableMoves) {
    currentBoard[index] = PLAYER;
    bestScore = Math.min(bestScore, minimax(currentBoard, true, depth + 1));
    currentBoard[index] = "";
  }
  return bestScore;
}

function getAvailableMoves(currentBoard) {
  return currentBoard
    .map((mark, index) => (mark ? null : index))
    .filter((index) => index !== null);
}

function resetScores() {
  scores = {
    player: 0,
    computer: 0,
    ties: 0,
  };
  renderScores();
  startRound();
}

cells.forEach((cell) => {
  cell.dataset.indexLabel = cell.getAttribute("aria-label");
  cell.addEventListener("click", handleCellClick);
});

newRoundButton.addEventListener("click", startRound);
resetScoreButton.addEventListener("click", resetScores);
playerFirstButton.addEventListener("click", () => setStartingPlayer(true));
computerFirstButton.addEventListener("click", () => setStartingPlayer(false));

renderScores();
startRound();
