// ============================================
// GAME VARIABLES & CONSTANTS
// ============================================

// Elements
const birdElement = document.getElementById("bird");
const scoreElement = document.getElementById("score");
const gameContainer = document.getElementById("gameContainer");
const startScreenElement = document.getElementById("startScreen");
const gameOverElement = document.getElementById("gameOver");
const finalScoreElement = document.getElementById("finalScore");
const highScoreDisplay = document.getElementById("highScoreDisplay");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

// Game dimensions (match CSS)
const gameWidth = 800;
const gameHeight = 700;

// Bird
const bird = {
  x: 60,
  y: 120,
  width: 40,
  height: 30,
  velocityY: 0,
  flapPower: -3,
  gravity: 0.06
};

// Pipes
const pipeWidth = 60;
const pipeGap = 150;
const pipeSpeed = 2.4;
const pipeSpawnInterval = 110; // frames

let score = 0;
let highScore = Number(localStorage.getItem("flappy_high_score") || "0");
let gameRunning = false;
let pipes = [];
let frameCount = 0;
let rafId = null;

// ============================================
// HELPERS
// ============================================

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function rectsOverlap(a, b) {
  return !(
    a.x + a.width <= b.x ||
    a.x >= b.x + b.width ||
    a.y + a.height <= b.y ||
    a.y >= b.y + b.height
  );
}

function updateHighScoreUI() {
  highScoreDisplay.textContent = String(highScore);
}

// ============================================
// UI + RESET
// ============================================

function resetBird() {
  bird.y = 120;
  bird.velocityY = 0;
  birdElement.style.left = bird.x + "px";
  birdElement.style.top = bird.y + "px";
  birdElement.style.transform = "rotate(0deg)";
}

function clearPipes() {
  for (const p of pipes) {
    p.topEl.remove();
    p.bottomEl.remove();
  }
  pipes = [];
}

function resetGameState() {
  score = 0;
  frameCount = 0;
  scoreElement.textContent = "0";
  finalScoreElement.textContent = "0";
  updateHighScoreUI();
  clearPipes();
  resetBird();
}

// ============================================
// INPUT
// ============================================

function flap() {
  if (!gameRunning) return;
  bird.velocityY = bird.flapPower;
}

function startFromInput() {
  // If start screen is showing, start game
  if (!gameRunning && startScreenElement.style.display !== "none") {
    startGame();
    return;
  }
  // If game is running, flap
  if (gameRunning) flap();
}

document.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    // If game over screen is visible, restart
    if (gameOverElement.style.display !== "none") {
      restartGame();
      return;
    }
    startFromInput();
  }
});

// Click/tap to flap/start
gameContainer.addEventListener("mousedown", () => {
  if (gameOverElement.style.display !== "none") {
    restartGame();
    return;
  }
  startFromInput();
});
gameContainer.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (gameOverElement.style.display !== "none") {
    restartGame();
    return;
  }
  startFromInput();
}, { passive: false });

// Buttons
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

// ============================================
// PIPES
// ============================================

function createPipePair() {
  const minTop = 60;
  const maxTop = gameHeight - 60 - pipeGap;
  const topHeight = clamp(
    Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop,
    minTop,
    maxTop
  );
  const bottomHeight = gameHeight - topHeight - pipeGap;

  const topEl = document.createElement("div");
  topEl.className = "pipe top";
  topEl.style.height = topHeight + "px";

  const bottomEl = document.createElement("div");
  bottomEl.className = "pipe bottom";
  bottomEl.style.height = bottomHeight + "px";

  gameContainer.appendChild(topEl);
  gameContainer.appendChild(bottomEl);

  const pipeObj = {
    x: gameWidth,
    topHeight,
    bottomHeight,
    scored: false,
    topEl,
    bottomEl
  };

  pipes.push(pipeObj);
}

function updatePipes() {
  // Spawn pipes
  if (frameCount % pipeSpawnInterval === 0) {
    createPipePair();
  }

  // Move + render pipes
  for (const p of pipes) {
    p.x -= pipeSpeed;

    p.topEl.style.left = p.x + "px";
    p.topEl.style.top = "0px";

    p.bottomEl.style.left = p.x + "px";
    p.bottomEl.style.bottom = "0px";

    // Score when bird passes pipe
    if (!p.scored && p.x + pipeWidth < bird.x) {
      p.scored = true;
      score += 1;
      scoreElement.textContent = String(score);
    }
  }

  // Remove off-screen pipes
  while (pipes.length > 0 && pipes[0].x + pipeWidth < -10) {
    const old = pipes.shift();
    old.topEl.remove();
    old.bottomEl.remove();
  }
}

// ============================================
// COLLISION
// ============================================

function checkCollisions() {
  // Bounds (top/bottom)
  if (bird.y < 0 || bird.y + bird.height > gameHeight) {
    return true;
  }

  const birdRect = { x: bird.x, y: bird.y, width: bird.width, height: bird.height };

  for (const p of pipes) {
    const topRect = { x: p.x, y: 0, width: pipeWidth, height: p.topHeight };
    const bottomRect = {
      x: p.x,
      y: gameHeight - p.bottomHeight,
      width: pipeWidth,
      height: p.bottomHeight
    };

    if (rectsOverlap(birdRect, topRect) || rectsOverlap(birdRect, bottomRect)) {
      return true;
    }
  }

  return false;
}

// ============================================
// BIRD UPDATE
// ============================================

function updateBird() {
  bird.velocityY += bird.gravity;
  bird.y += bird.velocityY;

  // Slight tilt for feel
  const tilt = clamp(bird.velocityY * 4, -25, 70);
  birdElement.style.transform = `rotate(${tilt}deg)`;

  birdElement.style.top = bird.y + "px";
}

// ============================================
// GAME LOOP
// ============================================

function gameLoop() {
  if (!gameRunning) return;

  frameCount++;
  updateBird();
  updatePipes();

  if (checkCollisions()) {
    endGame();
    return;
  }

  rafId = requestAnimationFrame(gameLoop);
}

// ============================================
// START / END / RESTART
// ============================================

function startGame() {
  // Hide overlays
  startScreenElement.style.display = "none";
  gameOverElement.style.display = "none";

  resetGameState();

  gameRunning = true;
  rafId = requestAnimationFrame(gameLoop);
}

function endGame() {
  gameRunning = false;
  if (rafId) cancelAnimationFrame(rafId);

  finalScoreElement.textContent = String(score);

  if (score > highScore) {
    highScore = score;
    localStorage.setItem("flappy_high_score", String(highScore));
  }
  updateHighScoreUI();

  gameOverElement.style.display = "flex";
}

function restartGame() {
  // Restart immediately from game over
  startGame();
}

// Initial UI state
updateHighScoreUI();
resetBird();
startScreenElement.style.display = "flex";
gameOverElement.style.display = "none";
