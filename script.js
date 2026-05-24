const X_MARK = "X";
const O_MARK = "O";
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
const computerModeButton = document.querySelector("#computerModeButton");
const localModeButton = document.querySelector("#localModeButton");
const xScoreLabel = document.querySelector("#xScoreLabel");
const oScoreLabel = document.querySelector("#oScoreLabel");
const playerScore = document.querySelector("#playerScore");
const computerScore = document.querySelector("#computerScore");
const tieScore = document.querySelector("#tieScore");

let board = Array(9).fill("");
let gameOver = false;
let inputLocked = false;
let xStarts = true;
let currentTurn = X_MARK;
let gameMode = "computer";
let roundToken = 0;
let scores = {
  x: 0,
  o: 0,
  ties: 0,
};

function renderBoard() {
  cells.forEach((cell, index) => {
    const mark = board[index];
    cell.textContent = mark;
    cell.classList.toggle("x", mark === X_MARK);
    cell.classList.toggle("o", mark === O_MARK);
    cell.classList.remove("win");
    cell.disabled = gameOver || inputLocked || Boolean(mark);
    cell.setAttribute("aria-label", `${cell.dataset.indexLabel || cell.getAttribute("aria-label")}${mark ? `, ${mark}` : ""}`);
  });
}

function renderControls() {
  computerModeButton.classList.toggle("active", gameMode === "computer");
  localModeButton.classList.toggle("active", gameMode === "local");
  playerFirstButton.classList.toggle("active", xStarts);
  computerFirstButton.classList.toggle("active", !xStarts);

  xScoreLabel.textContent = gameMode === "computer" ? "Player" : "Player X";
  oScoreLabel.textContent = gameMode === "computer" ? "Computer" : "Player O";
  playerFirstButton.textContent = gameMode === "computer" ? "You first" : "X first";
  computerFirstButton.textContent = gameMode === "computer" ? "Computer first" : "O first";
}

function renderScores() {
  playerScore.textContent = scores.x;
  computerScore.textContent = scores.o;
  tieScore.textContent = scores.ties;
}

function setMode(mode) {
  if (gameMode === mode) {
    return;
  }

  gameMode = mode;
  resetScores();
}

function setStartingPlayer(startsWithX) {
  xStarts = startsWithX;
  renderControls();
  startRound();
}

function startRound() {
  roundToken += 1;
  board = Array(9).fill("");
  gameOver = false;
  currentTurn = xStarts ? X_MARK : O_MARK;
  inputLocked = gameMode === "computer" && currentTurn === O_MARK;
  renderControls();
  updateTurnMessage();
  renderBoard();

  if (inputLocked) {
    const activeToken = roundToken;
    window.setTimeout(() => computerMove(activeToken), 350);
  }
}

function handleCellClick(event) {
  const index = Number(event.currentTarget.dataset.index);

  if (gameOver || inputLocked || board[index]) {
    return;
  }

  board[index] = currentTurn;
  renderBoard();

  if (finishIfNeeded()) {
    return;
  }

  if (gameMode === "local") {
    currentTurn = currentTurn === X_MARK ? O_MARK : X_MARK;
    updateTurnMessage();
    renderBoard();
    return;
  }

  currentTurn = O_MARK;
  inputLocked = true;
  updateTurnMessage();
  renderBoard();
  const activeToken = roundToken;
  window.setTimeout(() => computerMove(activeToken), 420);
}

function computerMove(activeToken) {
  if (gameOver || activeToken !== roundToken || gameMode !== "computer") {
    return;
  }

  const bestMove = getBestMove(board);
  if (bestMove !== null) {
    board[bestMove] = O_MARK;
  }

  renderBoard();

  if (!finishIfNeeded()) {
    currentTurn = X_MARK;
    inputLocked = false;
    updateTurnMessage();
    renderBoard();
  }
}

function updateTurnMessage() {
  if (gameMode === "local") {
    statusText.textContent = `Player ${currentTurn}'s turn.`;
    return;
  }

  statusText.textContent = currentTurn === X_MARK ? "Your turn. Place an X." : "Computer is choosing a square.";
}

function finishIfNeeded() {
  const result = getResult(board);

  if (!result) {
    return false;
  }

  gameOver = true;
  inputLocked = false;

  if (result.winner === X_MARK) {
    scores.x += 1;
    statusText.textContent = gameMode === "computer" ? "You win this round." : "Player X wins this round.";
  } else if (result.winner === O_MARK) {
    scores.o += 1;
    statusText.textContent = gameMode === "computer" ? "Computer wins this round." : "Player O wins this round.";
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
    currentBoard[index] = O_MARK;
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

  if (result?.winner === O_MARK) {
    return 10 - depth;
  }

  if (result?.winner === X_MARK) {
    return depth - 10;
  }

  if (result?.winner === "tie") {
    return 0;
  }

  const availableMoves = getAvailableMoves(currentBoard);

  if (isComputerTurn) {
    let bestScore = -Infinity;
    for (const index of availableMoves) {
      currentBoard[index] = O_MARK;
      bestScore = Math.max(bestScore, minimax(currentBoard, false, depth + 1));
      currentBoard[index] = "";
    }
    return bestScore;
  }

  let bestScore = Infinity;
  for (const index of availableMoves) {
    currentBoard[index] = X_MARK;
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
    x: 0,
    o: 0,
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
computerModeButton.addEventListener("click", () => setMode("computer"));
localModeButton.addEventListener("click", () => setMode("local"));

renderScores();
startRound();
