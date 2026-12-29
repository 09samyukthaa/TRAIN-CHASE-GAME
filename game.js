const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("scoreValue");
const speedEl = document.getElementById("speedValue");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const GROUND_Y = GAME_HEIGHT - 95;
const TRACK_Y = GROUND_Y + 12;

const state = {
  started: false,
  score: 0,
  speed: 260,
  trackOffset: 0,
  lastTime: 0,
};

function startGame() {
  if (!state.started) {
    state.started = true;
  }
}

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    startGame();
  }
});

canvas.addEventListener("click", startGame);

function update(dt) {
  if (!state.started) {
    return;
  }

  state.trackOffset = (state.trackOffset + state.speed * dt) % 48;
  state.score += dt * 10;

  scoreEl.textContent = Math.floor(state.score);
  speedEl.textContent = Math.round(state.speed * 0.35);
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#0f172a");
  sky.addColorStop(0.65, "#1e293b");
  sky.addColorStop(1, "#334155");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GROUND_Y);

  // Distant moon
  ctx.fillStyle = "rgba(248, 250, 252, 0.9)";
  ctx.beginPath();
  ctx.arc(GAME_WIDTH - 110, 85, 28, 0, Math.PI * 2);
  ctx.fill();

  // Ground
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);
}

function drawTracks() {
  // Railway sleepers (ties)
  ctx.fillStyle = "#475569";
  for (let x = -state.trackOffset; x < GAME_WIDTH + 48; x += 48) {
    ctx.fillRect(x, TRACK_Y + 6, 26, 8);
  }

  // Steel rails
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(0, TRACK_Y, GAME_WIDTH, 4);
  ctx.fillRect(0, TRACK_Y + 14, GAME_WIDTH, 4);
}

function drawTrainPreview() {
  const trainX = 110;
  const trainY = TRACK_Y - 58;

  // Train body
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(trainX, trainY, 150, 52);

  // Cabin
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(trainX + 12, trainY - 26, 56, 26);

  // Window
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(trainX + 24, trainY - 18, 32, 14);

  // Chimney
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(trainX + 114, trainY - 20, 18, 20);

  // Wheels
  ctx.fillStyle = "#cbd5e1";
  for (const offset of [28, 75, 122]) {
    ctx.beginPath();
    ctx.arc(trainX + offset, TRACK_Y - 2, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStartOverlay() {
  if (state.started) {
    return;
  }

  ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 36px Segoe UI, sans-serif";
  ctx.fillText("TRAIN CHASE", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "18px Segoe UI, sans-serif";
  ctx.fillText("Press SPACE or Click to Start", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20);
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();
  drawTracks();
  drawTrainPreview();
  drawStartOverlay();
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
  state.lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  state.lastTime = timestamp;
  gameLoop(timestamp);
});
