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
  cloudOffset: 0,
  mountainOffset: 0,
  hillOffset: 0,
  poleOffset: 0,
  lastTime: 0,
};

const STARS = [
  { x: 75, y: 55, r: 1.4 },
  { x: 165, y: 92, r: 1.1 },
  { x: 250, y: 42, r: 1.8 },
  { x: 340, y: 78, r: 1.2 },
  { x: 430, y: 36, r: 1.5 },
  { x: 525, y: 88, r: 1.1 },
  { x: 610, y: 50, r: 1.6 },
  { x: 705, y: 105, r: 1.3 },
  { x: 840, y: 48, r: 1.5 },
];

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
  state.cloudOffset = (state.cloudOffset + state.speed * 0.06 * dt) % GAME_WIDTH;
  state.mountainOffset = (state.mountainOffset + state.speed * 0.14 * dt) % 300;
  state.hillOffset = (state.hillOffset + state.speed * 0.32 * dt) % 240;
  state.poleOffset = (state.poleOffset + state.speed * 0.78 * dt) % 220;
  state.score += dt * 10;
  state.score += dt * 10;

  scoreEl.textContent = Math.floor(state.score);
  speedEl.textContent = Math.round(state.speed * 0.35);
}

function drawBackground() {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#0b1120");
  sky.addColorStop(0.55, "#1e293b");
  sky.addColorStop(1, "#334155");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GROUND_Y);

  // Stars
  ctx.fillStyle = "rgba(248, 250, 252, 0.75)";
  for (const star of STARS) {
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moon with soft glow
  const moonX = GAME_WIDTH - 110;
  const moonY = 82;
  ctx.fillStyle = "rgba(248, 250, 252, 0.14)";
  ctx.beginPath();
  ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
  ctx.beginPath();
  ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds
  ctx.fillStyle = "rgba(148, 163, 184, 0.18)";
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 260 - state.cloudOffset) % (GAME_WIDTH + 160) + (GAME_WIDTH + 160)) % (GAME_WIDTH + 160) - 80;
    const cy = 65 + (i % 2) * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 55, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy - 8, 35, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant mountains (far parallax)
  ctx.fillStyle = "#172033";
  for (let x = -state.mountainOffset; x < GAME_WIDTH + 300; x += 300) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + 95, GROUND_Y - 125);
    ctx.lineTo(x + 195, GROUND_Y - 45);
    ctx.lineTo(x + 255, GROUND_Y - 95);
    ctx.lineTo(x + 300, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  // Rolling hills & treeline (mid parallax)
  ctx.fillStyle = "#1e293b";
  for (let x = -state.hillOffset; x < GAME_WIDTH + 240; x += 240) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.quadraticCurveTo(x + 60, GROUND_Y - 58, x + 120, GROUND_Y - 18);
    ctx.quadraticCurveTo(x + 180, GROUND_Y - 48, x + 240, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  // Utility poles & overhead wires (near parallax)
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  for (let x = -state.poleOffset; x < GAME_WIDTH + 220; x += 220) {
    // Pole
    ctx.fillStyle = "#334155";
    ctx.fillRect(x, GROUND_Y - 110, 6, 110);
    ctx.fillRect(x - 10, GROUND_Y - 102, 26, 4);

    // Sagging wire to next pole
    ctx.beginPath();
    ctx.moveTo(x + 3, GROUND_Y - 100);
    ctx.quadraticCurveTo(x + 113, GROUND_Y - 82, x + 223, GROUND_Y - 100);
    ctx.stroke();

    // Roadside bush
    ctx.fillStyle = "#14532d";
    ctx.beginPath();
    ctx.arc(x + 85, GROUND_Y - 4, 14, Math.PI, 0);
    ctx.arc(x + 102, GROUND_Y - 4, 18, Math.PI, 0);
    ctx.fill();
  }

  // Ground & embankment
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);

  // Gravel ballast bed
  ctx.fillStyle = "#1f2937";
  ctx.fillRect(0, TRACK_Y - 4, GAME_WIDTH, 32);
}

function drawTracks() {
  // Railway sleepers (ties)
  ctx.fillStyle = "#475569";
  for (let x = -state.trackOffset; x < GAME_WIDTH + 48; x += 48) {
    ctx.fillRect(x, TRACK_Y + 4, 24, 12);
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 4, TRACK_Y + 2, 4, 4);
    ctx.fillRect(x + 16, TRACK_Y + 2, 4, 4);
    ctx.fillStyle = "#475569";
  }

  // Steel rails
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(0, TRACK_Y, GAME_WIDTH, 4);
  ctx.fillRect(0, TRACK_Y + 14, GAME_WIDTH, 4);

  // Rail highlight
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, TRACK_Y, GAME_WIDTH, 1.5);
  ctx.fillRect(0, TRACK_Y + 14, GAME_WIDTH, 1.5);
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
