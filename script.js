/* ===================== FIX THE INTERNET ===================== */
/* Pure HTML/CSS/JS — no frameworks. Drop into VS Code, run with Live Server. */

(() => {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const state = {
    stage: 0,
    stability: 0,
    chaos: 1,
    wrongClicks: 0,
    debugUnlocked: false,
    audio: null,
    noiseGain: null,
    padGain: null,
  };

  const narratorLines = {
    0: "the internet is broken. i need your help.",
    1: "drag the pieces back where they belong.",
    2: "five tiny bugs are hiding in the void. find them.",
    3: "the static is hiding a word. type it.",
    4: "remember what we lost. click each fragment.",
    5: "you did it. it's breathing again.",
  };

  /* ---------- Narrator typing ---------- */
  const narratorEl = $("#narratorText");
  let typingTimer = null;
  function typeLine(text) {
    clearTimeout(typingTimer);
    narratorEl.textContent = "";
    let i = 0;
    const tick = () => {
      narratorEl.textContent = text.slice(0, i++);
      if (i <= text.length) typingTimer = setTimeout(tick, 28);
    };
    tick();
  }

  /* ---------- HUD ---------- */
  function setStability(v) {
    state.stability = Math.max(0, Math.min(100, v));
    state.chaos = 1 - state.stability / 100;
    document.documentElement.style.setProperty("--chaos", state.chaos.toFixed(2));
    $("#stabilityBar").style.width = state.stability + "%";
    $("#stabilityText").textContent = `STABILITY ${Math.round(state.stability)}%`;
    $("#sysLabel").textContent =
      state.stability < 25 ? "SYSTEM: CRITICAL" :
      state.stability < 60 ? "SYSTEM: UNSTABLE" :
      state.stability < 100 ? "SYSTEM: RECOVERING" : "SYSTEM: STABLE";
    updateAudio();
    if (state.stability >= 100) document.body.classList.add("stable");
    else document.body.classList.remove("stable");
  }

  /* ---------- Stage navigation ---------- */
  function goStage(n) {
    state.stage = n;
    $$(".screen").forEach((s) => s.classList.add("hidden"));
    const next = document.querySelector(`.screen[data-screen="${n}"]`);
    if (next) next.classList.remove("hidden");
    $("#stageLabel").textContent = `STAGE ${n} / 5`;
    typeLine(narratorLines[n] || "");
    setStability(n * 20);
  }

  /* ---------- Cursor trail ---------- */
  const trail = $("#cursorTrail");
  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; });
  function animateCursor() {
    // laggy when chaos high, snappy when calm
    const lag = 0.08 + 0.18 * state.chaos;
    tx += (mx - tx) * lag;
    ty += (my - ty) * lag;
    trail.style.transform = `translate(${tx - 11}px, ${ty - 11}px) scale(${1 + state.chaos * 0.3})`;
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  /* ---------- Error stack spam (stage 0) ---------- */
  const errors = [
    "TypeError: reality is undefined",
    "Uncaught ReferenceError: hope is not defined",
    "ERR_CONNECTION_TO_HUMANITY_REFUSED",
    "WARN: emotional packet loss 87%",
    "stack overflow in /soul.js:404",
    "fatal: cannot read property 'meaning' of null",
  ];
  const errorStack = $("#errorStack");
  let errorTimer = null;
  function startErrors() {
    stopErrors();
    errorTimer = setInterval(() => {
      if (state.stage > 0) return;
      const div = document.createElement("div");
      div.textContent = "× " + errors[Math.floor(Math.random() * errors.length)];
      errorStack.appendChild(div);
      if (errorStack.children.length > 6) errorStack.removeChild(errorStack.firstChild);
    }, 700);
  }
  function stopErrors() {
    clearInterval(errorTimer);
    errorStack.innerHTML = "";
  }

  /* ---------- Stage 0: boot ---------- */
  $("#bootBtn").addEventListener("click", () => {
    stopErrors();
    goStage(1);
  });

  /* ---------- Stage 1: drag & drop ---------- */
  let dragged = null;
  $$(".piece").forEach((p) => {
    p.addEventListener("dragstart", (e) => {
      dragged = p;
      e.dataTransfer.setData("text/plain", p.dataset.piece);
    });
  });
  $$(".slot").forEach((slot) => {
    slot.addEventListener("dragover", (e) => { e.preventDefault(); slot.classList.add("over"); });
    slot.addEventListener("dragleave", () => slot.classList.remove("over"));
    slot.addEventListener("drop", (e) => {
      e.preventDefault();
      slot.classList.remove("over");
      if (!dragged) return;
      if (dragged.dataset.piece === slot.dataset.slot) {
        slot.classList.add("filled");
        slot.textContent = dragged.dataset.piece.toUpperCase() + " ✓";
        dragged.classList.add("placed");
        const placed = $$(".slot.filled").length;
        setStability(20 + placed * 5);
        if (placed === 4) setTimeout(() => goStage(2), 700);
      } else {
        flashWrong();
      }
      dragged = null;
    });
  });

  /* ---------- Stage 2: hidden nodes ---------- */
  function buildNodes() {
    const field = $("#nodeField");
    field.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const n = document.createElement("div");
      n.className = "node";
      n.style.left = (5 + Math.random() * 90) + "%";
      n.style.top = (5 + Math.random() * 85) + "%";
      n.addEventListener("click", () => {
        if (n.classList.contains("found")) return;
        n.classList.add("found");
        const found = $$(".node.found").length;
        $("#nodeCount").textContent = found;
        setStability(40 + found * 4);
        if (found === 5) setTimeout(() => goStage(3), 600);
      });
      field.appendChild(n);
    }
  }

  /* ---------- Stage 3: cipher ---------- */
  const cipherWord = "repair";
  $("#cipher").textContent = cipherWord.split("").map(() => "█").join(" ");
  $("#cipherInput").addEventListener("input", (e) => {
    const v = e.target.value.toLowerCase();
    const display = cipherWord.split("").map((c, i) => (v[i] ? v[i] : "█")).join(" ");
    $("#cipher").textContent = display;
    if (v === cipherWord) {
      setStability(80);
      setTimeout(() => goStage(4), 600);
    } else if (v.length === cipherWord.length) {
      flashWrong();
      e.target.value = "";
      $("#cipher").textContent = cipherWord.split("").map(() => "█").join(" ");
    }
  });

  /* ---------- Stage 4: memory fragments ---------- */
  const fragmentTexts = [
    "the first cat video",
    "a midnight google search",
    "an honest blog post",
    "someone's first hello world",
    "a song you listened to on repeat",
    "a meme that made you cry-laugh",
  ];
  function buildFragments() {
    const wrap = $("#fragments");
    wrap.innerHTML = "";
    fragmentTexts.forEach((t) => {
      const f = document.createElement("div");
      f.className = "fragment";
      f.textContent = "??? ???";
      f.addEventListener("click", () => {
        if (f.classList.contains("collected")) return;
        f.classList.add("collected");
        f.textContent = t;
        const got = $$(".fragment.collected").length;
        setStability(80 + got * (20 / fragmentTexts.length));
        if (got === fragmentTexts.length) setTimeout(() => goStage(5), 900);
      });
      wrap.appendChild(f);
    });
  }

  /* ---------- Stage 5: restart ---------- */
  $("#restartBtn").addEventListener("click", () => {
    document.body.classList.remove("stable");
    $$(".slot").forEach((s) => { s.className = "slot"; s.textContent = s.dataset.slot.toUpperCase(); });
    $$(".piece").forEach((p) => p.classList.remove("placed"));
    $("#nodeCount").textContent = "0";
    $("#cipherInput").value = "";
    $("#cipher").textContent = cipherWord.split("").map(() => "█").join(" ");
    buildNodes(); buildFragments();
    goStage(0);
    startErrors();
  });

  /* ---------- Wrong-click tracking → debug console ---------- */
  function flashWrong() {
    state.wrongClicks++;
    document.body.animate(
      [{ filter: "hue-rotate(0)" }, { filter: "hue-rotate(80deg)" }, { filter: "hue-rotate(0)" }],
      { duration: 220 }
    );
    typeLine("that's not it. try again.");
    if (state.wrongClicks >= 5 && !state.debugUnlocked) {
      state.debugUnlocked = true;
      $("#debug").classList.remove("hidden");
      typeLine("debug console unlocked. type 'patch reality'.");
    }
  }

  /* ---------- Debug console ---------- */
  const debugInput = $("#debugInput");
  const debugLog = $("#debugLog");
  function logDebug(msg) {
    const d = document.createElement("div");
    d.textContent = "> " + msg;
    debugLog.appendChild(d);
    debugLog.scrollTop = debugLog.scrollHeight;
  }
  debugInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const cmd = debugInput.value.trim().toLowerCase();
    debugInput.value = "";
    logDebug(cmd);
    if (cmd === "patch reality") { setStability(state.stability + 25); logDebug("reality patched. +25%"); }
    else if (cmd === "stabilize") { setStability(100); logDebug("forced stable."); goStage(5); }
    else if (cmd === "skip") { goStage(Math.min(5, state.stage + 1)); logDebug("stage skipped."); }
    else logDebug("unknown command.");
  });

  /* ---------- WebAudio (procedural, no assets) ---------- */
  function initAudio() {
    if (state.audio) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Noise (chaos)
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer; noise.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass"; noiseFilter.frequency.value = 800;
      const noiseGain = ctx.createGain(); noiseGain.gain.value = 0.08;
      noise.connect(noiseFilter).connect(noiseGain).connect(ctx.destination);
      noise.start();

      // Pad (calm)
      const pad = ctx.createOscillator();
      pad.type = "sine"; pad.frequency.value = 220;
      const pad2 = ctx.createOscillator();
      pad2.type = "sine"; pad2.frequency.value = 330;
      const padGain = ctx.createGain(); padGain.gain.value = 0;
      pad.connect(padGain); pad2.connect(padGain); padGain.connect(ctx.destination);
      pad.start(); pad2.start();

      state.audio = ctx;
      state.noiseGain = noiseGain;
      state.padGain = padGain;
    } catch (e) { /* audio blocked */ }
  }
  function updateAudio() {
    if (!state.audio) return;
    state.noiseGain.gain.linearRampToValueAtTime(0.12 * state.chaos, state.audio.currentTime + 0.4);
    state.padGain.gain.linearRampToValueAtTime(0.04 * (1 - state.chaos), state.audio.currentTime + 0.4);
  }
  window.addEventListener("click", initAudio, { once: true });

  /* ---------- Boot ---------- */
  buildNodes();
  buildFragments();
  goStage(0);
  startErrors();
})();
