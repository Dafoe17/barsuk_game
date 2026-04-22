const els = {
  stage: document.querySelector("[data-stage]"),
  catButton: document.querySelector("[data-cat-button]"),
  catArt: document.querySelector("[data-cat-art]"),
  score: document.querySelector("[data-score]"),
  streak: document.querySelector("[data-streak]"),
  hearts: Array.from(document.querySelectorAll("[data-heart]")),
  progress: document.querySelector("[data-progress]"),
  whisper: document.querySelector("[data-whisper]"),
  live: document.querySelector("[data-live]"),
  fx: document.querySelector("[data-fx]"),
  overlay: document.querySelector("[data-overlay]"),
  endTitle: document.querySelector("[data-end-title]"),
  endHeading: document.querySelector("[data-end-heading]"),
  endCopy: document.querySelector("[data-end-copy]"),
  restart: document.querySelector("[data-restart]"),
  sound: document.querySelector("[data-sound]"),
};

const ART_SRC = {
  sleep: ["images/closed.png", "images/sleep"],
  open: ["images/open.png", "images/open"],
};

const FALLBACK_ART = {
  sleep: toDataUri(buildCatSvg("sleep")),
  open: toDataUri(buildCatSvg("open")),
};

const state = {
  phase: "sleep",
  petting: false,
  blockUntilRelease: false,
  pointerId: null,
  score: 0,
  combo: 0,
  cuddle: 0,
  hearts: 3,
  caughtThisOpen: false,
  ended: false,
  muted: false,
  currentArt: "sleep",
  nextPhaseAt: 0,
  petAccumulator: 0,
  petParticleAccumulator: 0,
  lastFrame: performance.now(),
  audio: null,
};

const PHASE_TEXT = {
  sleep: "Барс спит. Держи тишину и гладь только во сне.",
  warning: "Внимание: Барс вот-вот откроет глаза. Стоп.",
  open: "Барс смотрит. Отпусти Барса.",
  caught: "Барс заметил движение.",
  win: "Барс доволен. Ты победил.",
  lose: "Барс запомнил нарушение.",
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const rand = (min, max) => min + Math.random() * (max - min);
const rnd = (max) => Math.random() * max;

function toDataUri(svg) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildCatSvg(mode) {
  const open = mode === "open";
  const eyes = open
    ? `
      <g transform="translate(0 0)">
        <ellipse cx="248" cy="214" rx="18" ry="22" fill="#fff8ea" stroke="#533020" stroke-width="7"/>
        <ellipse cx="352" cy="214" rx="18" ry="22" fill="#fff8ea" stroke="#533020" stroke-width="7"/>
        <circle cx="252" cy="220" r="8" fill="#5b3828"/>
        <circle cx="348" cy="220" r="8" fill="#5b3828"/>
        <circle cx="246" cy="214" r="3.5" fill="#fff"/>
        <circle cx="342" cy="214" r="3.5" fill="#fff"/>
      </g>`
    : `
      <g stroke="#533020" stroke-width="9" stroke-linecap="round" fill="none">
        <path d="M228 214c14 14 28 14 42 0"/>
        <path d="M330 214c14 14 28 14 42 0"/>
      </g>
      <path d="M238 203l-14-7M260 201l-8-12M362 203l14-7M340 201l8-12" stroke="#533020" stroke-width="6" stroke-linecap="round"/>`;

  const note = open
    ? ""
    : `
      <g fill="#ff9fb1" opacity="0.95" font-family="Trebuchet MS, sans-serif" font-weight="700" font-size="44">
        <text x="128" y="122">z</text>
        <text x="94" y="172" transform="rotate(-12 94 172)">z</text>
        <text x="140" y="196" transform="rotate(8 140 196)">z</text>
      </g>`;

  const mood = open
    ? `
      <path d="M288 260c18 16 34 16 50 0" stroke="#533020" stroke-width="8" stroke-linecap="round" fill="none"/>
      <path d="M258 270c11 8 20 8 31 0" stroke="#ff9ca7" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M342 270c11 8 20 8 31 0" stroke="#ff9ca7" stroke-width="6" stroke-linecap="round" fill="none"/>`
    : `
      <path d="M284 258c8 8 16 8 24 0" stroke="#533020" stroke-width="8" stroke-linecap="round" fill="none"/>
      <circle cx="276" cy="260" r="4" fill="#533020"/>
      <circle cx="324" cy="260" r="4" fill="#533020"/>`;

  return `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="${open ? "Барс с открытыми глазами" : "Спящий Барс"}">
    <defs>
      <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#6a4330" flood-opacity="0.22"/>
      </filter>
      <linearGradient id="fur" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#fde0b8"/>
        <stop offset="58%" stop-color="#f7c98d"/>
        <stop offset="100%" stop-color="#e8b57b"/>
      </linearGradient>
      <linearGradient id="furSoft" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fff1d2"/>
        <stop offset="100%" stop-color="#f5d4a7"/>
      </linearGradient>
      <linearGradient id="cheek" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffd4ce"/>
        <stop offset="100%" stop-color="#ffb8c0"/>
      </linearGradient>
    </defs>

    ${note}

    <g filter="url(#shadow)" stroke="#533020" stroke-linecap="round" stroke-linejoin="round" stroke-width="8">
      <ellipse cx="300" cy="360" rx="158" ry="120" fill="url(#fur)"/>
      <ellipse cx="301" cy="376" rx="106" ry="70" fill="url(#furSoft)" opacity="0.72" stroke="none"/>
      <circle cx="300" cy="226" r="110" fill="url(#fur)"/>
      <polygon points="226,152 180,96 218,120 240,156" fill="url(#fur)"/>
      <polygon points="374,152 420,96 382,120 360,156" fill="url(#fur)"/>
      <polygon points="206,138 184,108 210,126" fill="#f3b9a5" stroke="none"/>
      <polygon points="394,138 416,108 390,126" fill="#f3b9a5" stroke="none"/>
      <path d="M418 366c48 20 76 56 84 96" fill="none"/>
      <path d="M418 366c30 4 42 24 52 44" fill="none"/>
      <ellipse cx="232" cy="360" rx="28" ry="22" fill="url(#furSoft)"/>
      <ellipse cx="368" cy="360" rx="28" ry="22" fill="url(#furSoft)"/>
      <ellipse cx="232" cy="360" rx="28" ry="22" fill="none"/>
      <ellipse cx="368" cy="360" rx="28" ry="22" fill="none"/>
      <ellipse cx="252" cy="280" rx="16" ry="13" fill="url(#cheek)" stroke="none"/>
      <ellipse cx="348" cy="280" rx="16" ry="13" fill="url(#cheek)" stroke="none"/>
      <path d="M238 296c18-10 34-10 52 0" fill="none"/>
      <path d="M310 296c18-10 34-10 52 0" fill="none"/>
      <path d="M286 250c10 10 18 10 28 0" fill="none"/>
      ${eyes}
      ${mood}
      <path d="M194 228c-26 8-40 18-54 28" fill="none"/>
      <path d="M406 228c26 8 40 18 54 28" fill="none"/>
      <path d="M188 250c-22 0-36 8-50 18" fill="none"/>
      <path d="M412 250c22 0 36 8 50 18" fill="none"/>
      <path d="M154 432c42 10 84 12 118 0" fill="none"/>
      <path d="M328 432c42 10 84 12 118 0" fill="none"/>
      <path d="M292 428c8 10 16 12 24 0" fill="none"/>
    </g>
  </svg>`;
}

function updateArt(next) {
  state.currentArt = next;
  els.catArt.alt = next === "sleep" ? "Спящий Барс" : "Барс с открытыми глазами";
  els.catArt.dataset.attempt = "0";
  els.catArt.src = ART_SRC[next][0];
}

function setMessage(text, announce = true) {
  els.whisper.textContent = text;
  if (announce) {
    els.live.textContent = text;
  }
}

function updateHUD() {
  els.score.textContent = Math.floor(state.score).toString();
  els.streak.textContent = state.combo.toString();
  els.progress.style.width = `${clamp(state.cuddle, 0, 100)}%`;

  els.hearts.forEach((heart, index) => {
    heart.classList.toggle("is-full", index < state.hearts);
    heart.textContent = index < state.hearts ? "❤" : "♡";
  });
}

function setStageClass() {
  els.stage.classList.toggle("is-sleep", state.phase === "sleep");
  els.stage.classList.toggle("is-open", state.phase === "open");
  els.stage.classList.toggle("is-petting", state.petting);
  els.stage.classList.toggle("is-caught", false);
  els.stage.classList.toggle("is-warning", false);
}

function phaseDuration(phase) {
  const difficulty = state.cuddle / 100;
  if (phase === "sleep") {
    return rand(Math.max(0.9, 2.2 - difficulty * 1.2), Math.max(1.3, 4.1 - difficulty * 1.7));
  }
  return rand(0.75 + difficulty * 0.25, 1.35 + difficulty * 0.4);
}

function schedulePhase(phase) {
  state.phase = phase;
  state.caughtThisOpen = false;
  state.nextPhaseAt = performance.now() + phaseDuration(phase) * 1000;
  updateArt(phase);
  setStageClass();
  setMessage(PHASE_TEXT[phase]);

  if (phase === "open" && state.petting) {
    catchPetting("open");
  }
}

function spawnParticle(type, x, y, text) {
  if (!els.fx) return;
  const node = document.createElement("span");
  node.className = `particle particle--${type}`;
  node.textContent = text;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;

  const dx = rnd(120) - 60;
  const dy = -(80 + rnd(100));
  const rot = rnd(180) - 90;
  const scale = 0.8 + rnd(0.65);
  const life = 720 + rnd(520);
  node.style.setProperty("--dx", `${dx}px`);
  node.style.setProperty("--dy", `${dy}px`);
  node.style.setProperty("--rot", `${rot}deg`);
  node.style.setProperty("--scale", scale.toFixed(3));
  node.style.setProperty("--scaleEnd", (scale * 1.25).toFixed(3));
  node.style.animation = `particleFloat ${life}ms cubic-bezier(.15,.6,.2,1) forwards`;

  els.fx.appendChild(node);
  node.addEventListener(
    "animationend",
    () => {
      node.remove();
    },
    { once: true }
  );

  while (els.fx.childElementCount > 120) {
    els.fx.firstElementChild?.remove();
  }
}

function spawnBurst(x, y, strong = false) {
  const palette = strong
    ? [
        { type: "spark", text: "✦" },
        { type: "heart", text: "♡" },
        { type: "paw", text: "✿" },
      ]
    : [
        { type: "heart", text: "♡" },
        { type: "paw", text: "✦" },
      ];

  palette.forEach((item, index) => {
    const count = strong ? 5 : 3;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + index * 0.4;
      const radius = 10 + rnd(38);
      spawnParticle(item.type, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, item.text);
    }
  });
}

function pointerCoords(event) {
  const rect = els.stage.getBoundingClientRect();
  return {
    x: clamp((event.clientX ?? rect.width / 2) - rect.left, 0, rect.width),
    y: clamp((event.clientY ?? rect.height / 2) - rect.top, 0, rect.height),
  };
}

function startAudio() {
  if (state.audio || state.muted) return;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.48;
  master.connect(ctx.destination);

  const purrFilter = ctx.createBiquadFilter();
  purrFilter.type = "lowpass";
  purrFilter.frequency.value = 260;
  purrFilter.Q.value = 0.8;

  const carrierA = ctx.createOscillator();
  carrierA.type = "sine";
  carrierA.frequency.value = 44;
  const carrierB = ctx.createOscillator();
  carrierB.type = "triangle";
  carrierB.frequency.value = 92;

  const purrGain = ctx.createGain();
  purrGain.gain.value = 0.03;

  carrierA.connect(purrFilter);
  carrierB.connect(purrFilter);
  purrFilter.connect(purrGain);
  purrGain.connect(master);

  const tremolo = ctx.createOscillator();
  tremolo.type = "sine";
  tremolo.frequency.value = 7.3;

  const tremoloDepth = ctx.createGain();
  tremoloDepth.gain.value = 0.018;
  tremolo.connect(tremoloDepth).connect(purrGain.gain);

  carrierA.start();
  carrierB.start();
  tremolo.start();

  state.audio = { ctx, master, purrGain };
}

function ensureAudio() {
  if (state.muted) return;
  startAudio();
  if (state.audio?.ctx.state === "suspended") {
    state.audio.ctx.resume().catch(() => {});
  }
}

function setPurr(active) {
  if (!state.audio || state.muted) return;
  const gain = state.audio.purrGain.gain;
  const now = state.audio.ctx.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(active ? 0.08 : 0.004, now, active ? 0.04 : 0.06);
}

function playPop() {
  if (!state.audio || state.muted) return;
  const { ctx, master } = state.audio;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(260, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.08);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
  osc.connect(gain).connect(master);
  osc.start();
  osc.stop(ctx.currentTime + 0.16);
}

function playSparkle() {
  if (!state.audio || state.muted) return;
  const { ctx, master } = state.audio;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(740, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(1240, ctx.currentTime + 0.14);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
  osc.connect(gain).connect(master);
  osc.start();
  osc.stop(ctx.currentTime + 0.2);
}

function startPetting(event) {
  if (state.ended || state.blockUntilRelease) return;

  ensureAudio();
  state.petting = true;
  state.pointerId = event.pointerId ?? null;
  els.stage.classList.add("is-petting");
  if (state.phase === "sleep") {
    setPurr(true);
  }

  const { x, y } = pointerCoords(event);
  spawnBurst(x, y, false);
  updateHUD();

  if (state.phase === "open") {
    catchPetting("pointer");
  }
}

function stopPetting() {
  state.petting = false;
  state.pointerId = null;
  state.blockUntilRelease = false;
  els.stage.classList.remove("is-petting");
  setPurr(false);
  setStageClass();
}

function catchPetting(source) {
  if (state.ended || state.caughtThisOpen) return;

  state.caughtThisOpen = true;
  state.blockUntilRelease = true;
  state.petting = false;
  state.combo = 0;
  state.petAccumulator = 0;
  state.petParticleAccumulator = 0;
  state.cuddle = Math.max(0, state.cuddle - 14);
  state.hearts = Math.max(0, state.hearts - 1);
  els.stage.classList.add("is-caught");
  els.stage.classList.remove("is-petting");
  updateArt("open");
  setPurr(false);
  playPop();
  spawnBurst(
    els.stage.clientWidth * 0.5,
    els.stage.clientHeight * 0.46,
    true
  );
  setMessage(PHASE_TEXT.caught);
  updateHUD();
  setTimeout(() => {
    if (!state.ended) {
      els.stage.classList.remove("is-caught");
      if (state.phase === "open") {
        setMessage(source === "open" ? "Он все еще смотрит..." : "Он все еще смотрит...");
      }
    }
  }, 420);

  if (state.hearts <= 0) {
    endGame(false);
  }
}

function endGame(win) {
  state.ended = true;
  state.petting = false;
  state.blockUntilRelease = false;
  state.pointerId = null;
  state.combo = 0;
  setPurr(false);
  els.stage.classList.remove("is-petting");
  els.overlay.classList.remove("overlay--hidden");
  els.overlay.setAttribute("aria-hidden", "false");
  if (win) {
    els.endTitle.textContent = "Победа";
    els.endHeading.textContent = "Барс очень доволен";
    els.endCopy.textContent = "Ты удержал ритм и вовремя отпускал Барса.";
    spawnBurst(els.stage.clientWidth * 0.5, els.stage.clientHeight * 0.34, true);
    playSparkle();
    setMessage(PHASE_TEXT.win);
  } else {
    els.endTitle.textContent = "Поражение";
    els.endHeading.textContent = "Барс тебя раскусил";
    els.endCopy.textContent = "Он не любит, когда его гладят в момент, когда он смотрит.";
    spawnBurst(els.stage.clientWidth * 0.5, els.stage.clientHeight * 0.44, false);
    playPop();
    setMessage(PHASE_TEXT.lose);
  }
  updateHUD();
}

function resetGame() {
  state.phase = "sleep";
  state.petting = false;
  state.blockUntilRelease = false;
  state.pointerId = null;
  state.score = 0;
  state.combo = 0;
  state.cuddle = 0;
  state.hearts = 3;
  state.caughtThisOpen = false;
  state.ended = false;
  state.petAccumulator = 0;
  state.petParticleAccumulator = 0;
  state.lastFrame = performance.now();

  els.overlay.classList.add("overlay--hidden");
  els.overlay.setAttribute("aria-hidden", "true");
  els.stage.classList.remove("is-caught", "is-warning", "is-open", "is-petting");
  schedulePhase("sleep");
  updateHUD();
}

function onPointerMove(event) {
  if (!state.petting || state.ended) return;
  if (state.pointerId !== null && event.pointerId !== state.pointerId) return;

  const { x, y } = pointerCoords(event);
  if (state.phase === "sleep") {
    spawnParticle("paw", x, y, "✿");
    spawnParticle("heart", x + rnd(28) - 14, y + rnd(26) - 13, "♡");
  }
}

function onPointerUp(event) {
  if (state.pointerId !== null && event.pointerId !== state.pointerId) return;
  stopPetting();
}

function onKeyDown(event) {
  if (event.repeat || state.ended) return;
  if (event.code !== "Space" && event.code !== "Enter") return;

  event.preventDefault();
  if (!state.petting) {
    const fakeEvent = {
      pointerId: 0,
      clientX: els.stage.getBoundingClientRect().left + els.stage.clientWidth / 2,
      clientY: els.stage.getBoundingClientRect().top + els.stage.clientHeight / 2,
    };
    startPetting(fakeEvent);
  }
}

function onKeyUp(event) {
  if (event.code !== "Space" && event.code !== "Enter") return;
  stopPetting();
}

function toggleSound() {
  state.muted = !state.muted;
  els.sound.textContent = state.muted ? "Звук: выкл" : "Звук: вкл";
  els.sound.setAttribute("aria-pressed", String(state.muted));
  if (state.muted) {
    setPurr(false);
  } else {
    ensureAudio();
    if (state.petting && state.phase === "sleep") setPurr(true);
  }
}

function tick(now) {
  const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
  state.lastFrame = now;

  if (!state.ended) {
    const remaining = state.nextPhaseAt - now;
    const warn = state.phase === "sleep" && remaining <= 420;
    els.stage.classList.toggle("is-warning", warn);

    if (remaining <= 0) {
      schedulePhase(state.phase === "sleep" ? "open" : "sleep");
    }

    if (state.petting && state.phase === "sleep" && !state.blockUntilRelease) {
      state.petAccumulator += dt;
      state.petParticleAccumulator += dt;

      const steps = Math.floor(state.petAccumulator / 0.12);
      if (steps > 0) {
        state.petAccumulator -= steps * 0.12;
        state.combo += steps;
        state.score += steps * (12 + Math.min(state.combo, 24) * 0.7);
        state.cuddle = clamp(state.cuddle + steps * (1.1 + Math.min(state.combo, 18) * 0.03), 0, 100);
        setMessage("Мррр... продолжай так же мягко", false);
        updateHUD();
        if (state.combo % 6 === 0) {
          playSparkle();
        }
      }

      if (state.petParticleAccumulator >= 0.1) {
        state.petParticleAccumulator = 0;
        const rect = els.stage.getBoundingClientRect();
        const x = rect.width * (0.48 + rnd(0.12) - 0.06);
        const y = rect.height * (0.62 + rnd(0.08) - 0.04);
        spawnParticle("heart", x + rnd(16) - 8, y, "♡");
      }

      setPurr(true);
    } else if (state.phase === "sleep") {
      setPurr(false);
      state.petAccumulator = 0;
    }

    if (state.phase === "open" && state.petting && !state.caughtThisOpen) {
      catchPetting("frame");
    }

    if (state.cuddle >= 100) {
      endGame(true);
    }
  }

  requestAnimationFrame(tick);
}

function attachEvents() {
  els.catButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (state.ended) return;
    try {
      els.catButton.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors on browsers that refuse it.
    }
    startPetting(event);
  });

  els.catButton.addEventListener("pointermove", onPointerMove);
  els.catButton.addEventListener("pointerup", onPointerUp);
  els.catButton.addEventListener("pointercancel", onPointerUp);
  els.catButton.addEventListener("lostpointercapture", () => {
    if (!state.blockUntilRelease) {
      stopPetting();
    }
  });

  document.addEventListener("pointerup", onPointerUp);
  document.addEventListener("keyup", onKeyUp);
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopPetting();
    }
  });

  els.restart.addEventListener("click", () => {
    resetGame();
  });
  els.sound.addEventListener("click", () => {
    toggleSound();
  });

  els.catArt.addEventListener("error", () => {
    const variant = state.currentArt;
    const sources = ART_SRC[variant];
    const attempt = Number(els.catArt.dataset.attempt || "0");
    const nextAttempt = attempt + 1;

    if (nextAttempt < sources.length) {
      els.catArt.dataset.attempt = String(nextAttempt);
      els.catArt.src = sources[nextAttempt];
      return;
    }

    els.catArt.src = FALLBACK_ART[variant];
  });
}

function boot() {
  attachEvents();
  updateArt("sleep");
  updateHUD();
  setStageClass();
  resetGame();
  requestAnimationFrame(tick);
}

boot();
