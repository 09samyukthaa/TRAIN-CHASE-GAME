const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("scoreValue");
const coinEl = document.getElementById("coinValue");
const timerEl = document.getElementById("timerValue");
const speedEl = document.getElementById("speedValue");

const mainMenuEl = document.getElementById("mainMenu");
const pauseOverlayEl = document.getElementById("pauseOverlay");
const resultOverlayEl = document.getElementById("resultOverlay");
const resultTitleEl = document.getElementById("resultTitle");
const finalScoreEl = document.getElementById("finalScoreValue");
const finalHopsEl = document.getElementById("finalHopsValue");
const btnNextLevelEl = document.getElementById("btnNextLevel");
const btnPauseEl = document.getElementById("btnPause");

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const GROUND_Y = GAME_HEIGHT - 95;
const TRACK_Y = GROUND_Y + 12;
const LEVEL_1_TARGET_SCORE = 300;
const LEVEL_2_TARGET_SCORE = 600;
const LEVEL_1_TARGET_HOPS = 3;
const LEVEL_2_TARGET_HOPS = 5;

const SoundFX = {
  ctx: null,
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },
  playJump() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(520, this.ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.14, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  },
  playCoin() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  },
  playCollision() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(45, this.ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.19);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.19);
  },
  playTrainChug() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(75, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(42, this.ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.09);
  },
  playWhistle() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const freq of [440, 554.37]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    }
  },
};

const state = {
  level: 1,
  started: false,
  paused: false,
  gameOver: false,
  won: false,
  score: 0,
  coinsCollected: 0,
  carHops: 0,
  wasOnTrain: false,
  timeLeft: 60,
  speed: 260,
  trackOffset: 0,
  cloudOffset: 0,
  mountainOffset: 0,
  hillOffset: 0,
  poleOffset: 0,
  wheelAngle: 0,
  trainBobPhase: 0,
  trainSwayPhase: 0,
  prevTrainSurge: 0,
  chugTimer: 0,
  shakeTime: 0,
  smokePuffs: [],
  particles: [],
  obstacles: [],
  coins: [],
  obstacleTimer: 1.5,
  coinTimer: 1.0,
  player: {
    x: 520,
    y: TRACK_Y,
    vx: 0,
    vy: 0,
    speed: 240,
    accel: 1600,
    friction: 1200,
    jumpForce: -560,
    gravity: 1400,
    onGround: true,
    slideTimer: 0,
    minX: 48,
    maxX: GAME_WIDTH - 40,
    width: 24,
    height: 40,
    runPhase: 0,
  },
  input: {
    left: false,
    right: false,
  },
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

function spawnParticles(x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 160,
      vy: -Math.random() * 120 - 20,
      r: 2 + Math.random() * 3,
      alpha: 1,
      color,
    });
  }
}

function showMainMenu() {
  state.started = false;
  state.paused = false;
  state.gameOver = false;
  mainMenuEl.classList.remove("hidden");
  pauseOverlayEl.classList.add("hidden");
  resultOverlayEl.classList.add("hidden");
  btnPauseEl.textContent = "Pause";
}

function togglePause() {
  if (!state.started || state.gameOver) return;
  state.paused = !state.paused;
  pauseOverlayEl.classList.toggle("hidden", !state.paused);
  btnPauseEl.textContent = state.paused ? "Resume" : "Pause";
}

function showResultOverlay() {
  resultTitleEl.textContent = state.won
    ? state.level === 1
      ? "LEVEL 1 COMPLETE!"
      : "YOU BEAT LEVEL 2!"
    : "TIME'S UP! YOU LOSE";
  resultTitleEl.style.color = state.won ? "#4ade80" : "#f87171";
  finalScoreEl.textContent = Math.floor(state.score);
  finalHopsEl.textContent = state.carHops;
  btnNextLevelEl.classList.toggle("hidden", !(state.won && state.level === 1));
  resultOverlayEl.classList.remove("hidden");
}

function loadLevel(levelNumber) {
  SoundFX.init();
  state.level = levelNumber;
  state.gameOver = false;
  state.won = false;
  state.paused = false;
  state.started = true;
  state.score = 0;
  state.coinsCollected = 0;
  state.carHops = 0;
  state.wasOnTrain = false;
  state.timeLeft = 60;
  state.speed = levelNumber === 2 ? 390 : 280;
  state.obstacles = [];
  state.coins = [];
  state.particles = [];
  state.shakeTime = 0;
  state.obstacleTimer = levelNumber === 2 ? 0.75 : 1.1;
  state.coinTimer = 0.8;
  state.player.x = 520;
  state.player.y = TRACK_Y;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.slideTimer = 0;
  state.player.onGround = true;
  scoreEl.textContent = "0";
  coinEl.textContent = "0";
  timerEl.textContent = "60";
  btnPauseEl.textContent = "Pause";
  mainMenuEl.classList.add("hidden");
  pauseOverlayEl.classList.add("hidden");
  resultOverlayEl.classList.add("hidden");
  SoundFX.playWhistle();
}

function startGame() {
  SoundFX.init();
  if (state.gameOver) {
    if (state.won && state.level === 1) {
      loadLevel(2);
    } else {
      loadLevel(state.level);
    }
    return;
  }
  if (!state.started) {
    loadLevel(state.level);
  }
}

document.getElementById("btnLevel1").addEventListener("click", () => loadLevel(1));
document.getElementById("btnLevel2").addEventListener("click", () => loadLevel(2));
btnPauseEl.addEventListener("click", togglePause);
document.getElementById("btnRestart").addEventListener("click", () => loadLevel(state.level));
document.getElementById("btnResume").addEventListener("click", togglePause);
document.getElementById("btnPauseRestart").addEventListener("click", () => loadLevel(state.level));
document.getElementById("btnPauseMenu").addEventListener("click", showMainMenu);
btnNextLevelEl.addEventListener("click", () => loadLevel(2));
document.getElementById("btnResultRestart").addEventListener("click", () => loadLevel(state.level));
document.getElementById("btnResultMenu").addEventListener("click", showMainMenu);

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (!state.started || state.gameOver) {
      startGame();
    } else if (state.player.onGround) {
      state.player.vy = state.player.jumpForce;
      state.player.onGround = false;
      SoundFX.playJump();
      spawnParticles(state.player.x, state.player.y, "#cbd5e1", 6);
    }
  }
  if ((event.code === "ArrowUp" || event.code === "KeyW") && state.started && !state.paused) {
    event.preventDefault();
    if (state.player.onGround) {
      state.player.vy = state.player.jumpForce;
      state.player.onGround = false;
      state.player.slideTimer = 0;
      SoundFX.playJump();
      spawnParticles(state.player.x, state.player.y, "#cbd5e1", 6);
    }
  }
  if ((event.code === "ArrowDown" || event.code === "KeyS") && state.started && !state.paused) {
    event.preventDefault();
    if (state.player.onGround && state.player.slideTimer <= 0) {
      state.player.slideTimer = 0.55;
      spawnParticles(state.player.x, state.player.y, "#94a3b8", 5);
    }
  }
  if (event.code === "KeyP" || event.code === "Escape") {
    togglePause();
  }
  if (event.code === "KeyR" && state.started) {
    event.preventDefault();
    state.gameOver = true;
    startGame();
  }
  if (event.code === "ArrowLeft" || event.code === "KeyA") {
    event.preventDefault();
    state.input.left = true;
  }
  if (event.code === "ArrowRight" || event.code === "KeyD") {
    event.preventDefault();
    state.input.right = true;
  }
});

window.addEventListener("keyup", (event) => {
  if (event.code === "KeyP" || event.code === "Escape") {
    togglePause();
  }
  if (event.code === "KeyR" && state.started) {
    event.preventDefault();
    state.gameOver = true;
    startGame();
  }
  if (event.code === "ArrowLeft" || event.code === "KeyA") {
    state.input.left = false;
  }
  if (event.code === "ArrowRight" || event.code === "KeyD") {
    state.input.right = false;
  }
});

window.addEventListener("blur", () => {
  state.input.left = false;
  state.input.right = false;
});

canvas.addEventListener("click", startGame);

function update(dt) {
  if (!state.started || state.paused || state.gameOver) {
    return;
  }

  state.trackOffset = (state.trackOffset + state.speed * dt) % 48;
  state.cloudOffset = (state.cloudOffset + state.speed * 0.06 * dt) % GAME_WIDTH;
  state.mountainOffset = (state.mountainOffset + state.speed * 0.14 * dt) % 300;
  state.hillOffset = (state.hillOffset + state.speed * 0.32 * dt) % 240;
  state.poleOffset = (state.poleOffset + state.speed * 0.78 * dt) % 220;
  state.wheelAngle = (state.wheelAngle + (state.speed / 12) * dt) % (Math.PI * 2);
  state.trainBobPhase += dt * 14;
  state.trainSwayPhase += dt * 1.8;
  state.chugTimer -= dt;
  if (state.chugTimer <= 0) {
    SoundFX.playTrainChug();
    state.chugTimer = Math.max(0.14, 0.28 - (state.speed - 280) * 0.0004);
  }
  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
  }
  const currentSurge = Math.sin(state.trainSwayPhase) * 10;
  const deltaSurge = currentSurge - state.prevTrainSurge;
  state.prevTrainSurge = currentSurge;
  state.player.runPhase += dt * 16;
  state.score += dt * 10;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  const elapsed = 60 - state.timeLeft;
  const baseSpeed = state.level === 2 ? 390 : 280;
  state.speed = baseSpeed + elapsed * 2.5;

  scoreEl.textContent = Math.floor(state.score);
  timerEl.textContent = Math.ceil(state.timeLeft);
  speedEl.textContent = Math.round(state.speed * 0.35);

  const targetScore = state.level === 2 ? LEVEL_2_TARGET_SCORE : LEVEL_1_TARGET_SCORE;
  const targetHops = state.level === 2 ? LEVEL_2_TARGET_HOPS : LEVEL_1_TARGET_HOPS;
  if (state.score >= targetScore && state.carHops >= targetHops) {
    state.won = true;
    state.gameOver = true;
    showResultOverlay();
    return;
  }

  if (state.timeLeft <= 0) {
    state.won = false;
    state.gameOver = true;
    showResultOverlay();
    return;
  }

  // Smooth horizontal player movement
  const { player, input } = state;
  if (player.slideTimer > 0) {
    player.slideTimer = Math.max(0, player.slideTimer - dt);
  }
  const activeHeight = player.slideTimer > 0 ? 20 : player.height;
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  if (moveDir !== 0) {
    player.vx += moveDir * player.accel * dt;
    player.vx = Math.max(-player.speed, Math.min(player.speed, player.vx));
  } else {
    const decel = player.friction * dt;
    if (Math.abs(player.vx) <= decel) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * decel;
    }
  }

  const prevY = player.y;
  if (state.wasOnTrain) {
    player.x += deltaSurge;
  }
  player.x = Math.max(player.minX, Math.min(player.maxX, player.x + player.vx * dt));

  // Gravity and jumping
  player.vy += player.gravity * dt;
  player.y += player.vy * dt;
  player.onGround = false;

  // Precise landing detection across train car platforms of different heights
  let landedOnTrain = false;
  if (player.vy >= 0) {
    const footHalfW = 8;
    const footLeft = player.x - footHalfW;
    const footRight = player.x + footHalfW;
    const platforms = getTrainPlatforms().sort((a, b) => a.y - b.y);

    for (const platform of platforms) {
      if (
        footRight >= platform.x &&
        footLeft <= platform.x + platform.width &&
        prevY <= platform.y + 8 &&
        player.y >= platform.y
      ) {
        player.y = platform.y;
        player.vy = 0;
        player.onGround = true;
        landedOnTrain = true;
        if (!state.wasOnTrain) {
          state.carHops += 1;
          spawnParticles(player.x, player.y, "#facc15", 8);
        }
        break;
      }
    }
  }
  state.wasOnTrain = landedOnTrain;

  // Ground landing
  if (player.y >= TRACK_Y) {
    player.y = TRACK_Y;
    player.vy = 0;
    player.onGround = true;
  }

  // Spawn & update obstacles (prevent impossible overlapping spawns)
  state.obstacleTimer -= dt;
  if (state.obstacleTimer <= 0) {
    const lastObs = state.obstacles[state.obstacles.length - 1];
    const minSafeGap = state.level === 2 ? 230 : 270;
    const canSpawn = !lastObs || GAME_WIDTH + 40 - lastObs.x >= minSafeGap;

    if (canSpawn) {
      const types =
        state.level === 2
          ? ["crate", "barrel", "barrier", "drone", "drone"]
          : ["crate", "barrel", "barrier", "drone"];
      const type = types[Math.floor(Math.random() * types.length)];
      const sizes = {
        crate: { width: 34, height: 34 },
        barrel: { width: 26, height: 36 },
        barrier: { width: 42, height: 38 },
        drone: { width: 36, height: 22 },
      };
      state.obstacles.push({
        type,
        x: GAME_WIDTH + 40,
        y: type === "drone" ? TRACK_Y - 30 : TRACK_Y,
        baseY: TRACK_Y - 30,
        width: sizes[type].width,
        height: sizes[type].height,
        phase: Math.random() * Math.PI * 2,
        extraVx: type === "drone" ? 70 : type === "barrel" && state.level === 2 ? 45 : 0,
      });
      const elapsed = 60 - state.timeLeft;
      state.obstacleTimer =
        state.level === 2
          ? Math.max(0.55, 0.95 - elapsed * 0.008) + Math.random() * 0.55
          : Math.max(0.75, 1.4 - elapsed * 0.012) + Math.random() * 0.8;
    }
  }

  for (let i = state.obstacles.length - 1; i >= 0; i--) {
    const obs = state.obstacles[i];
    const prevObsTop = obs.y - obs.height;
    obs.phase += dt * 4.5;
    obs.x -= (state.speed + obs.extraVx) * dt;
    if (obs.type === "drone") {
      obs.y = obs.baseY + Math.sin(obs.phase) * 24;
    }

    // Player vs obstacle collision (prevent passing through, allow landing on top)
    const halfW = 9;
    const pLeft = player.x - halfW;
    const pRight = player.x + halfW;
    const pTop = player.y - activeHeight;
    const pBottom = player.y;

    const obsTop = obs.y - obs.height;
    const obsRight = obs.x + obs.width;

    if (pRight > obs.x && pLeft < obsRight && pBottom > obsTop && pTop < obs.y) {
      if (player.vy >= 0 && prevY <= prevObsTop + 10) {
        // Land on top of static or moving obstacle
        player.y = obsTop;
        player.vy = 0;
        player.onGround = true;
        player.x = Math.max(
          player.minX,
          Math.min(player.maxX, player.x - (state.speed + obs.extraVx) * dt)
        );
      } else {
        // Push player out horizontally so they cannot pass through
        const overlapLeft = pRight - obs.x;
        const overlapRight = obsRight - pLeft;
        if (overlapLeft < overlapRight) {
          if (obs.x - halfW < player.minX) {
            SoundFX.playCollision();
            state.won = false;
            state.gameOver = true;
            showResultOverlay();
            return;
          }
          player.x = obs.x - halfW;
        } else {
          player.x = Math.min(player.maxX, obsRight + halfW);
        }
        if (Math.abs(player.vx) > 20) {
          SoundFX.playCollision();
          state.shakeTime = 0.14;
          spawnParticles(player.x, player.y - 16, "#f87171", 10);
        }
        player.vx = 0;
      }
    }

    if (obs.x + obs.width < -20) {
      state.obstacles.splice(i, 1);
    }
  }

  // Spawn & update collectible coins
  state.coinTimer -= dt;
  if (state.coinTimer <= 0) {
    const heights = [TRACK_Y - 22, TRACK_Y - 72, TRACK_Y - 96];
    const coinY = heights[Math.floor(Math.random() * heights.length)];
    state.coins.push({
      x: GAME_WIDTH + 30,
      y: coinY,
      r: 10,
      phase: Math.random() * Math.PI * 2,
    });
    state.coinTimer = 0.9 + Math.random() * 1.1;
  }

  for (let i = state.coins.length - 1; i >= 0; i--) {
    const coin = state.coins[i];
    coin.x -= state.speed * dt;
    coin.phase += dt * 6;

    const pLeft = player.x - 12;
    const pRight = player.x + 12;
    const pTop = player.y - activeHeight;
    const pBottom = player.y;

    if (
      pRight > coin.x - coin.r &&
      pLeft < coin.x + coin.r &&
      pBottom > coin.y - coin.r &&
      pTop < coin.y + coin.r
    ) {
      state.score += 25;
      state.coinsCollected += 1;
      scoreEl.textContent = Math.floor(state.score);
      coinEl.textContent = state.coinsCollected;
      SoundFX.playCoin();
      spawnParticles(coin.x, coin.y, "#facc15", 10);
      state.coins.splice(i, 1);
      continue;
    }

    if (coin.x + coin.r < -20) {
      state.coins.splice(i, 1);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.alpha -= dt * 2.2;
    if (p.alpha <= 0) {
      state.particles.splice(i, 1);
    }
  }

  // Spawn & update chimney smoke puffs (capped for performance)
  if (state.smokePuffs.length < 40 && Math.random() < dt * 8) {
    state.smokePuffs.push({
      x: 416,
      y: TRACK_Y - 82,
      r: 5 + Math.random() * 4,
      alpha: 0.65,
      vx: -state.speed * 0.45 - Math.random() * 25,
      vy: -28 - Math.random() * 18,
    });
  }

  for (let i = state.smokePuffs.length - 1; i >= 0; i--) {
    const puff = state.smokePuffs[i];
    puff.x += puff.vx * dt;
    puff.y += puff.vy * dt;
    puff.r += dt * 12;
    puff.alpha -= dt * 0.45;
    if (puff.alpha <= 0) {
      state.smokePuffs.splice(i, 1);
    }
  }
  state.score += dt * 10;

  scoreEl.textContent = Math.floor(state.score);
  speedEl.textContent = Math.round(state.speed * 0.35);
}

const skyGradLvl1 = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
skyGradLvl1.addColorStop(0, "#0b1120");
skyGradLvl1.addColorStop(0.55, "#1e293b");
skyGradLvl1.addColorStop(1, "#334155");

const skyGradLvl2 = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
skyGradLvl2.addColorStop(0, "#1e1b4b");
skyGradLvl2.addColorStop(0.55, "#4c1d95");
skyGradLvl2.addColorStop(1, "#7c2d12");

function drawBackground() {
  // Sky gradient (cached for performance)
  ctx.fillStyle = state.level === 2 ? skyGradLvl2 : skyGradLvl1;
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

  // Far parallax: Level 1 mountains, Level 2 industrial city skyline
  if (state.level === 2) {
    ctx.fillStyle = "#1e1b4b";
    for (let x = -state.mountainOffset; x < GAME_WIDTH + 300; x += 300) {
      ctx.fillRect(x + 10, GROUND_Y - 110, 48, 110);
      ctx.fillRect(x + 68, GROUND_Y - 150, 56, 150);
      ctx.fillRect(x + 135, GROUND_Y - 85, 42, 85);
      ctx.fillRect(x + 190, GROUND_Y - 130, 62, 130);
    }
  } else {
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

  // Near parallax: Level 1 utility poles, Level 2 signal gantries & bridge girders
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  for (let x = -state.poleOffset; x < GAME_WIDTH + 220; x += 220) {
    if (state.level === 2) {
      // Steel signal gantry
      ctx.fillStyle = "#475569";
      ctx.fillRect(x, GROUND_Y - 140, 8, 140);
      ctx.fillRect(x - 18, GROUND_Y - 132, 44, 6);

      // Signal lights (red & green)
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(x - 8, GROUND_Y - 122, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(x + 16, GROUND_Y - 122, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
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

function drawWheel(x, y, radius) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(state.wheelAngle);

  // Outer tire
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner rim
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
  ctx.fill();

  // Rotating spokes
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * -radius * 0.65, Math.sin(angle) * -radius * 0.65);
    ctx.lineTo(Math.cos(angle) * radius * 0.65, Math.sin(angle) * radius * 0.65);
    ctx.stroke();
  }

  // Center hub
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSmoke() {
  for (const puff of state.smokePuffs) {
    ctx.fillStyle = `rgba(203, 213, 225, ${puff.alpha})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function getTrainCars() {
  const bob = state.started ? Math.sin(state.trainBobPhase) * 1.6 : 0;
  const surge = state.started ? Math.sin(state.trainSwayPhase) * 10 : 0;

  return {
    bob,
    surge,
    cars: [
      { x: 16 + surge, y: TRACK_Y - 52 + bob, width: 88, height: 42, color: "#0f766e", accent: "#5eead4" },
      { x: 130 + surge, y: TRACK_Y - 62 + bob, width: 92, height: 52, color: "#2563eb", accent: "#93c5fd" },
      { x: 250 + surge, y: TRACK_Y - 50 + bob, width: 88, height: 40, color: "#1d4ed8", accent: "#93c5fd" },
    ],
    locoX: 368 + surge,
    locoY: TRACK_Y - 58 + bob,
  };
}

function getTrainPlatforms() {
  const { cars, locoX, locoY } = getTrainCars();
  const platforms = cars.map((car) => ({
    x: car.x,
    width: car.width,
    y: car.y - 5,
  }));

  platforms.push({ x: locoX, width: 142, y: locoY });
  platforms.push({ x: locoX + 3, width: 60, y: locoY - 28 });
  return platforms;
}

function drawTrainCar(x, y, width, height, color, accentColor) {
  // Coupler bar
  ctx.fillStyle = "#475569";
  ctx.fillRect(x + width, y + height - 14, 28, 4);

  // Car body
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);

  // Roof
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(x - 2, y - 5, width + 4, 6);

  // Accent stripe
  ctx.fillStyle = accentColor;
  ctx.fillRect(x, y + height - 16, width, 5);

  // Windows
  ctx.fillStyle = "#fef08a";
  const winCount = 3;
  const winGap = (width - 24) / winCount;
  for (let i = 0; i < winCount; i++) {
    ctx.fillRect(x + 14 + i * winGap, y + 10, 20, 14);
  }

  // Bogie frame & wheels
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(x + 10, y + height, width - 20, 5);
  drawWheel(x + 24, TRACK_Y - 2, 10);
  drawWheel(x + width - 24, TRACK_Y - 2, 10);
}

function drawTrain() {
  const { cars, locoX, locoY } = getTrainCars();

  drawSmoke();

  // Trailing cars (left to right) with wider gaps and varied heights
  for (const car of cars) {
    drawTrainCar(car.x, car.y, car.width, car.height, car.color, car.accent);
  }

  // Main boiler & body
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(locoX, locoY, 142, 48);

  // Gold/yellow trim stripe
  ctx.fillStyle = "#facc15";
  ctx.fillRect(locoX, locoY + 34, 142, 4);

  // Cabin
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(locoX + 6, locoY - 24, 54, 24);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(locoX + 3, locoY - 28, 60, 5);

  // Cabin window
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(locoX + 16, locoY - 17, 34, 13);

  // Chimney
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(locoX + 114, locoY - 22, 18, 22);
  ctx.fillRect(locoX + 111, locoY - 25, 24, 4);

  // Cowcatcher (front bumper)
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.moveTo(locoX + 142, locoY + 30);
  ctx.lineTo(locoX + 160, locoY + 48);
  ctx.lineTo(locoX + 142, locoY + 48);
  ctx.closePath();
  ctx.fill();

  // Headlight & beam
  ctx.fillStyle = "#fef08a";
  ctx.fillRect(locoX + 140, locoY + 12, 6, 10);

  const beam = ctx.createLinearGradient(locoX + 146, 0, locoX + 310, 0);
  beam.addColorStop(0, "rgba(254, 240, 138, 0.35)");
  beam.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(locoX + 146, locoY + 14);
  ctx.lineTo(locoX + 310, locoY - 12);
  ctx.lineTo(locoX + 310, locoY + 44);
  ctx.lineTo(locoX + 146, locoY + 20);
  ctx.closePath();
  ctx.fill();

  // Locomotive wheels
  drawWheel(locoX + 26, TRACK_Y - 2, 11);
  drawWheel(locoX + 74, TRACK_Y - 2, 11);
  drawWheel(locoX + 120, TRACK_Y - 2, 11);
}

function drawCoins() {
  for (const coin of state.coins) {
    const scaleX = Math.max(0.25, Math.abs(Math.cos(coin.phase)));
    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.scale(scaleX, 1);

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(0, 0, coin.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ca8a04";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fef08a";
    ctx.fillRect(-2, -5, 4, 10);
    ctx.restore();
  }
}

function drawPlayer() {
  const { x, y, runPhase, slideTimer } = state.player;
  if (slideTimer > 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sliding body
    ctx.fillStyle = "#f97316";
    ctx.fillRect(-14, -14, 24, 11);
    ctx.fillStyle = "#334155";
    ctx.fillRect(8, -10, 12, 6);
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(-10, -18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const stride = state.started ? Math.sin(runPhase) : 0;
  const bob = state.started ? Math.abs(Math.cos(runPhase)) * 3 : 0;

  ctx.save();
  ctx.translate(x, y - bob);

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, bob, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back leg
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(-stride * 10, -2);
  ctx.stroke();

  // Back arm
  ctx.strokeStyle = "#ea580c";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(stride * 9, -17);
  ctx.stroke();

  // Torso (jacket)
  ctx.fillStyle = "#f97316";
  ctx.fillRect(-6, -30, 12, 17);

  // Trailing scarf
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, -29);
  ctx.quadraticCurveTo(-14, -31 + stride * 2, -22, -26 - stride * 2);
  ctx.stroke();

  // Front leg
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(stride * 10, -2);
  ctx.stroke();

  // Head
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(1, -37, 7, 0, Math.PI * 2);
  ctx.fill();

  // Cap / hair
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(0, -39, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(0, -40, 10, 3);

  // Front arm
  ctx.strokeStyle = "#fb923c";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(-stride * 9, -17);
  ctx.stroke();

  ctx.restore();
}

function drawObstacles() {
  for (const obs of state.obstacles) {
    const topY = obs.y - obs.height;

    if (obs.type === "crate") {
      // Wooden crate
      ctx.fillStyle = "#b45309";
      ctx.fillRect(obs.x, topY, obs.width, obs.height);
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 3;
      ctx.strokeRect(obs.x + 1.5, topY + 1.5, obs.width - 3, obs.height - 3);
      ctx.beginPath();
      ctx.moveTo(obs.x + 3, topY + 3);
      ctx.lineTo(obs.x + obs.width - 3, obs.y - 3);
      ctx.moveTo(obs.x + obs.width - 3, topY + 3);
      ctx.lineTo(obs.x + 3, obs.y - 3);
      ctx.stroke();
    } else if (obs.type === "barrel") {
      // Metal barrel
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(obs.x, topY + 2, obs.width, obs.height - 4);
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(obs.x - 1, topY, obs.width + 2, 4);
      ctx.fillRect(obs.x - 1, obs.y - 4, obs.width + 2, 4);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(obs.x, topY + 11, obs.width, 3);
      ctx.fillRect(obs.x, topY + 22, obs.width, 3);
    } else if (obs.type === "barrier") {
      // Railway warning barrier
      ctx.fillStyle = "#475569";
      ctx.fillRect(obs.x + 4, topY + 10, 5, obs.height - 10);
      ctx.fillRect(obs.x + obs.width - 9, topY + 10, 5, obs.height - 10);

      // Striped warning board
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(obs.x, topY + 6, obs.width, 14);
      ctx.fillStyle = "#ef4444";
      for (let sx = 0; sx < obs.width; sx += 12) {
        ctx.fillRect(obs.x + sx, topY + 6, 6, 14);
      }

      // Warning beacon
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(obs.x + obs.width / 2, topY + 3, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "drone") {
      // Hovering moving drone obstacle
      ctx.fillStyle = "#334155";
      ctx.fillRect(obs.x, topY + 4, obs.width, obs.height - 6);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(obs.x + 4, topY, obs.width - 8, 4);

      // Glowing red sensor eye
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(obs.x + 8, topY + obs.height / 2, 4, 0, Math.PI * 2);
      ctx.fill();

      // Thruster glow
      ctx.fillStyle = "rgba(56, 189, 248, 0.7)";
      ctx.fillRect(obs.x + 10, obs.y - 2, obs.width - 20, 3);
    }
  }
}

function drawCanvasHUD() {
  const targetScore = state.level === 2 ? LEVEL_2_TARGET_SCORE : LEVEL_1_TARGET_SCORE;
  const targetHops = state.level === 2 ? LEVEL_2_TARGET_HOPS : LEVEL_1_TARGET_HOPS;
  const scoreDone = state.score >= targetScore;
  const hopsDone = state.carHops >= targetHops;

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
  ctx.fillRect(16, 16, 250, 56);
  ctx.fillRect(GAME_WIDTH - 156, 16, 140, 36);

  ctx.font = "bold 15px Segoe UI, sans-serif";
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillStyle = scoreDone ? "#4ade80" : "#38bdf8";
  ctx.fillText(
    `LVL ${state.level} | SCORE: ${Math.floor(state.score)} / ${targetScore}${scoreDone ? " ✓" : ""}`,
    26,
    32
  );

  ctx.fillStyle = hopsDone ? "#4ade80" : "#facc15";
  ctx.fillText(
    `CAR HOPS: ${Math.min(state.carHops, targetHops)} / ${targetHops}${hopsDone ? " ✓" : ""}`,
    26,
    56
  );

  ctx.textAlign = "right";
  ctx.fillStyle = state.timeLeft <= 10 ? "#f87171" : "#facc15";
  ctx.fillText(`TIME: ${Math.ceil(state.timeLeft)}s`, GAME_WIDTH - 28, 34);
  ctx.restore();
}

function drawStartOverlay() {
  if (state.gameOver) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.textAlign = "center";
    ctx.fillStyle = state.won ? "#4ade80" : "#f87171";
    ctx.font = "bold 36px Segoe UI, sans-serif";
    const title = state.won
      ? state.level === 1
        ? "LEVEL 1 COMPLETE!"
        : "YOU BEAT LEVEL 2!"
      : "TIME'S UP! YOU LOSE";
    ctx.fillText(title, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 22px Segoe UI, sans-serif";
    ctx.fillText(`FINAL SCORE: ${Math.floor(state.score)}`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 8);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "18px Segoe UI, sans-serif";
    const prompt =
      state.won && state.level === 1
        ? "Press SPACE or Click for Level 2"
        : "Press SPACE, R, or Click to Restart";
    ctx.fillText(prompt, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 44);
    return;
  }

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

function drawParticles() {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.save();
  if (state.shakeTime > 0) {
    const mag = 4;
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  drawBackground();
  drawTracks();
  drawTrain();
  drawObstacles();
  drawCoins();
  drawPlayer();
  drawParticles();
  ctx.restore();
  drawCanvasHUD();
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
