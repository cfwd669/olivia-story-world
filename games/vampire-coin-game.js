const VampireCoinGame = (() => {
  const TARGET_SCORE = 20;
  const BG_URL = "./games/yellowstone-coin-bg.jpg";

  const CHARACTERS = [
    { id: "olivia", label: "Olivia", fallbackIcon: "👧", spriteUrl: "./games/sprites/olivia.png" },
    { id: "ivy", label: "Ivy", fallbackIcon: "👧", spriteUrl: "./games/sprites/ivy.png" },
    { id: "mr-kitty", label: "Mr. Kitty Cat", fallbackIcon: "🐱", spriteUrl: "./games/sprites/mr-kitty.png" }
  ];

  const VAMPIRE_SPRITE = {
    url: "./games/sprites/vampire-queen.png",
    fallbackIcon: "🧛‍♀️",
    drawSize: 76,
    radius: 26
  };

  const COINS = [
    {
      kind: "gold",
      points: 5,
      spriteUrl: "./games/sprites/coin-gold.png",
      drawSize: 46,
      radius: 20,
      speed: 2.3,
      fallbackColor: "#facc15"
    },
    {
      kind: "silver",
      points: 3,
      spriteUrl: "./games/sprites/coin-silver.png",
      drawSize: 40,
      radius: 17,
      speed: 2.6,
      fallbackColor: "#e2e8f0"
    },
    {
      kind: "copper",
      points: 1,
      spriteUrl: "./games/sprites/coin-copper.png",
      drawSize: 36,
      radius: 15,
      speed: 2.9,
      fallbackColor: "#fb923c"
    }
  ];

  let state = null;
  let rafId = null;
  let keys = { left: false, right: false };
  let onCrownEarned = null;
  let sprites = {};
  let bgImg = null;
  let assetsLoaded = false;

  function preloadAssets() {
    if (assetsLoaded) return;
    assetsLoaded = true;

    bgImg = new Image();
    bgImg.src = BG_URL;

    CHARACTERS.forEach(c => {
      const img = new Image();
      img.src = c.spriteUrl;
      sprites[c.id] = img;
    });

    const queenImg = new Image();
    queenImg.src = VAMPIRE_SPRITE.url;
    sprites.vampire = queenImg;

    COINS.forEach(coin => {
      const img = new Image();
      img.src = coin.spriteUrl;
      sprites[`coin-${coin.kind}`] = img;
    });
  }

  function mount(container, options = {}) {
    preloadAssets();
    onCrownEarned = options.onCrownEarned || null;

    container.innerHTML = `
      <div class="w-full max-w-4xl mx-auto flex flex-col gap-3">
        <!-- Top Score HUD -->
        <div class="glass-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-4">
            <div class="text-sm font-extrabold text-[#4a2e16]">
              Points: <span id="vc-score" class="text-amber-600 text-lg">0</span> / ${TARGET_SCORE}
            </div>
            <div id="vc-lives" class="text-sm font-extrabold text-rose-600">❤️❤️❤️</div>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold text-[#6d4c30]">
            ${COINS.map(c => `
              <span class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/90 border border-[#e2cfb5]">
                <img src="${c.spriteUrl}" alt="${c.kind}" class="w-4 h-4 object-contain" onerror="this.style.display='none'" />
                <span>${c.kind[0].toUpperCase() + c.kind.slice(1)} +${c.points}</span>
              </span>
            `).join("")}
            <span class="px-2 py-1 rounded-full bg-purple-100 text-purple-900">Dodge Vampire Queen</span>
          </div>
        </div>

        <!-- Character Selector (Olivia, Ivy, Mr. Kitty Cat ONLY) -->
        <div id="vc-picker" class="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs font-extrabold uppercase tracking-wide text-[#7c5836]">Choose your character:</span>
            ${CHARACTERS.map((c, i) => `
              <button type="button" data-char="${c.id}"
                class="vc-char-btn inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                  i === 0 ? "bg-[#4a2e16] text-white border-[#4a2e16]" : "bg-white text-[#4a2e16] border-[#dfc9ac]"
                }">
                <img src="${c.spriteUrl}" alt="${c.label}" class="w-6 h-6 object-contain rounded-sm"
                  onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';" />
                <span style="display:none;">${c.fallbackIcon}</span>
                <span>${c.label}</span>
              </button>
            `).join("")}
          </div>
          <button id="vc-start-btn" type="button"
            class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow-xs">
            Start Catching →
          </button>
        </div>

        <!-- Game Canvas -->
        <div class="relative rounded-3xl overflow-hidden border-4 border-[#8c6440] shadow-2xl bg-[#120b1d]">
          <canvas id="vc-canvas" width="900" height="520" class="w-full h-auto block touch-none"></canvas>
          <div id="vc-overlay" class="hidden absolute inset-0 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 text-center gap-3">
            <div id="vc-end-icon" class="text-6xl">👑</div>
            <h3 id="vc-end-title" class="brand-font text-3xl font-bold"></h3>
            <p id="vc-end-sub" class="text-sm font-semibold text-white/90"></p>
            <button id="vc-retry-btn" type="button"
              class="mt-1 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 text-sm font-extrabold">
              Play Again
            </button>
          </div>
        </div>

        <!-- Touch / Mobile Controls -->
        <div class="flex sm:hidden justify-center gap-4">
          <button id="vc-left" type="button" class="flex-1 py-3 rounded-2xl bg-white border border-[#dfc9ac] font-extrabold text-[#4a2e16]">← Left</button>
          <button id="vc-right" type="button" class="flex-1 py-3 rounded-2xl bg-white border border-[#dfc9ac] font-extrabold text-[#4a2e16]">Right →</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector("#vc-canvas");
    let selectedChar = CHARACTERS[0];

    container.querySelectorAll(".vc-char-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedChar = CHARACTERS.find(c => c.id === btn.dataset.char) || CHARACTERS[0];
        container.querySelectorAll(".vc-char-btn").forEach(b => {
          const active = b === btn;
          b.className = `vc-char-btn inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
            active ? "bg-[#4a2e16] text-white border-[#4a2e16]" : "bg-white text-[#4a2e16] border-[#dfc9ac]"
          }`;
        });
      });
    });

    const startRound = () => {
      cancelAnimationFrame(rafId);
      container.querySelector("#vc-overlay").classList.add("hidden");
      state = {
        character: selectedChar,
        playerX: canvas.width / 2,
        playerY: canvas.height - 64,
        playerDrawSize: 96,
        playerRadius: 34,
        facing: "right",
        score: 0,
        lives: 3,
        entities: [],
        frame: 0,
        ended: false
      };
      updateHud(container);
      loop(container, canvas);
    };

    container.querySelector("#vc-start-btn").addEventListener("click", startRound);
    container.querySelector("#vc-retry-btn").addEventListener("click", startRound);

    const onKeyDown = e => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    };
    const onKeyUp = e => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const moveByPointer = e => {
      if (!state || state.ended) return;
      const rect = canvas.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      if (relX < state.playerX - 2) state.facing = "left";
      else if (relX > state.playerX + 2) state.facing = "right";
      state.playerX = Math.max(48, Math.min(canvas.width - 48, relX));
    };
    canvas.addEventListener("pointermove", e => {
      if (e.buttons || e.pointerType === "touch") moveByPointer(e);
    });
    canvas.addEventListener("pointerdown", moveByPointer);

    const leftBtn = container.querySelector("#vc-left");
    const rightBtn = container.querySelector("#vc-right");
    leftBtn?.addEventListener("pointerdown", () => (keys.left = true));
    leftBtn?.addEventListener("pointerup", () => (keys.left = false));
    leftBtn?.addEventListener("pointerleave", () => (keys.left = false));
    rightBtn?.addEventListener("pointerdown", () => (keys.right = true));
    rightBtn?.addEventListener("pointerup", () => (keys.right = false));
    rightBtn?.addEventListener("pointerleave", () => (keys.right = false));

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }

  function updateHud(container) {
    container.querySelector("#vc-score").textContent = state.score;
    container.querySelector("#vc-lives").textContent = "❤️".repeat(Math.max(0, state.lives)) || "💔";
  }

  function spawnEntity(canvas) {
    const roll = Math.random();
    const x = 55 + Math.random() * (canvas.width - 110);
    if (roll < 0.28) {
      state.entities.push({
        type: "vampire",
        x,
        y: -44,
        drawSize: VAMPIRE_SPRITE.drawSize,
        radius: VAMPIRE_SPRITE.radius,
        speed: 2.7 + Math.random() * 1.4
      });
    } else {
      const coinRoll = Math.random();
      const spec = coinRoll < 0.25 ? COINS[0] : coinRoll < 0.6 ? COINS[1] : COINS[2];
      state.entities.push({
        type: "coin",
        ...spec,
        x,
        y: -30,
        speed: spec.speed + Math.random() * 0.8
      });
    }
  }

  function loop(container, canvas) {
    const ctx = canvas.getContext("2d");

    const step = () => {
      if (!state || state.ended) return;
      state.frame += 1;

      if (keys.left) {
        state.playerX -= 7.5;
        state.facing = "left";
      }
      if (keys.right) {
        state.playerX += 7.5;
        state.facing = "right";
      }
      state.playerX = Math.max(48, Math.min(canvas.width - 48, state.playerX));

      if (state.frame % 34 === 0) spawnEntity(canvas);

      // Draw Yellowstone background image (with twilight gradient fallback)
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, "#150d24");
        grad.addColorStop(0.65, "#2a1b3d");
        grad.addColorStop(1, "#0d2b26");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Update & draw falling coins & Vampire Queens
      for (let i = state.entities.length - 1; i >= 0; i--) {
        const ent = state.entities[i];
        ent.y += ent.speed;

        const dist = Math.hypot(ent.x - state.playerX, ent.y - state.playerY);
        if (dist < ent.radius + state.playerRadius) {
          if (ent.type === "coin") {
            state.score += ent.points;
            updateHud(container);
            state.entities.splice(i, 1);
            if (state.score >= TARGET_SCORE) {
              finish(container, true);
              return;
            }
            continue;
          } else {
            state.lives -= 1;
            updateHud(container);
            state.entities.splice(i, 1);
            if (state.lives <= 0) {
              finish(container, false);
              return;
            }
            continue;
          }
        }

        if (ent.y > canvas.height + 60) {
          state.entities.splice(i, 1);
          continue;
        }

        if (ent.type === "coin") {
          const cImg = sprites[`coin-${ent.kind}`];
          const half = ent.drawSize / 2;
          if (cImg && cImg.complete && cImg.naturalWidth > 0) {
            ctx.drawImage(cImg, ent.x - half, ent.y - half, ent.drawSize, ent.drawSize);
          } else {
            ctx.beginPath();
            ctx.arc(ent.x, ent.y, ent.radius, 0, Math.PI * 2);
            ctx.fillStyle = ent.fallbackColor;
            ctx.fill();
          }
          ctx.font = "bold 12px Fredoka, Nunito, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#fef9c3";
          ctx.fillText(`+${ent.points}`, ent.x, ent.y + half + 10);
        } else {
          const queenImg = sprites.vampire;
          const half = ent.drawSize / 2;
          if (queenImg && queenImg.complete && queenImg.naturalWidth > 0) {
            ctx.drawImage(queenImg, ent.x - half, ent.y - half, ent.drawSize, ent.drawSize);
          } else {
            ctx.font = "44px serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(VAMPIRE_SPRITE.fallbackIcon, ent.x, ent.y);
          }
        }
      }

      // Draw ONLY the selected character (Olivia, Ivy, or Mr. Kitty Cat)
      const pHalf = state.playerDrawSize / 2;
      const playerImg = sprites[state.character.id];
      if (playerImg && playerImg.complete && playerImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(state.playerX, state.playerY);
        if (state.facing === "left") ctx.scale(-1, 1);
        ctx.drawImage(playerImg, -pHalf, -pHalf, state.playerDrawSize, state.playerDrawSize);
        ctx.restore();
      } else {
        ctx.font = "52px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(state.character.fallbackIcon, state.playerX, state.playerY);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  }

  function finish(container, won) {
    state.ended = true;
    cancelAnimationFrame(rafId);
    const overlay = container.querySelector("#vc-overlay");
    overlay.classList.remove("hidden");
    container.querySelector("#vc-end-icon").textContent = won ? "👑" : "🦇";
    container.querySelector("#vc-end-title").textContent = won ? "Crown Earned!" : "Caught by a Vampire Queen!";
    container.querySelector("#vc-end-sub").textContent = won
      ? `${state.character.label} collected ${state.score} points!`
      : `${state.character.label} reached ${state.score} / ${TARGET_SCORE} points.`;
    if (won && typeof onCrownEarned === "function") onCrownEarned();
  }

  return { mount };
})();
