const GAME_MODE = localStorage.getItem("gameMode") || "ai";
const AI_DIFFICULTY = localStorage.getItem("difficulty") || "medium";

const SETTINGS = {
  music: localStorage.getItem("music") !== "off",
  sfx: localStorage.getItem("sfx") !== "off",
  fx: localStorage.getItem("fx") !== "off",
  animations: localStorage.getItem("animations") !== "off",
  speed: localStorage.getItem("speed") || "normal"
};

const ANIMATION = {
  gemTravelMs: SETTINGS.speed === "fast" ? 220 : 520,
  afterDropMs: SETTINGS.speed === "fast" ? 40 : 120,
  rivalThinkMs: SETTINGS.speed === "fast" ? 700 : 1800,
  rivalMessageMs: SETTINGS.speed === "fast" ? 400 : 1100,
  afterCaptureMs: SETTINGS.speed === "fast" ? 400 : 1200
};

const SFX = {
  drop: "assets/sfx/gem-drop.mp3",
  capture: "assets/sfx/capture.mp3",
  extraTurn: "assets/sfx/extra-turn.mp3",
  victory: "assets/sfx/victory.mp3",
  defeat: "assets/sfx/defeat.mp3"
};

const MUSIC = {
  ambient: "assets/ambient.mp3"
};

const gemTypes = ["ruby", "emerald", "sapphire", "amethyst"];

const route = [
  6, 7, 8, 9, 10, 11,
  "playerStore",
  5, 4, 3, 2, 1, 0,
  "enemyStore"
];

let ambientMusic = null;

const gameState = {
  pits: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  playerStore: 0,
  enemyStore: 0,
  currentTurn: "player",
  gameOver: false,
  locked: false
};

/* =========================
   HELPERS
========================= */

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function setMessage(text) {
  const message = document.getElementById("gameMessage");
  if (message) message.textContent = text;
}

function saveSetting(key, enabled) {
  localStorage.setItem(key, enabled ? "on" : "off");
}

function updateToggleVisual(button, enabled) {
  if (!button) return;

  button.classList.toggle("active", enabled);
  button.textContent = enabled ? "ON" : "OFF";
}

/* =========================
   AUDIO
========================= */

function playSfx(name, volume = 0.5) {
  if (!SETTINGS.sfx) return;

  const src = SFX[name];
  if (!src) return;

  const audio = new Audio(src);
  audio.volume = volume;
  audio.play().catch(() => {});
}

function initAmbientMusic() {
  if (!SETTINGS.music) return;
  if (ambientMusic) return;

  ambientMusic = new Audio(MUSIC.ambient);
  ambientMusic.loop = true;
  ambientMusic.volume = 0.22;
  ambientMusic.play().catch(() => {});
}

function toggleMusic(enabled) {
  SETTINGS.music = enabled;
  saveSetting("music", enabled);

  if (!enabled && ambientMusic) {
    ambientMusic.pause();
  }

  if (enabled) {
    initAmbientMusic();
    ambientMusic?.play().catch(() => {});
  }
}

/* =========================
   UI
========================= */

function showOverlay(id) {
  document.getElementById(id)?.classList.add("show");
}

function hideOverlay(id) {
  document.getElementById(id)?.classList.remove("show");
}

function transitionToPage(url) {
  let transition = document.querySelector(".page-transition");

  if (!transition) {
    transition = document.createElement("div");
    transition.classList.add("page-transition");
    document.body.appendChild(transition);
  }

  requestAnimationFrame(() => {
    transition.classList.add("show");
  });

  setTimeout(() => {
    window.location.href = url;
  }, 1250);
}

function bindOptionsPanel() {
  const closeButtons = document.querySelectorAll("[data-close]");
  const musicToggle = document.getElementById("musicToggle");
  const sfxToggle = document.getElementById("sfxToggle");
  const fxToggle = document.getElementById("fxToggle");
  const animationsToggle = document.getElementById("animationsToggle");
  const speedButtons = document.querySelectorAll(".speed-btn");

  updateToggleVisual(musicToggle, SETTINGS.music);
  updateToggleVisual(sfxToggle, SETTINGS.sfx);
  updateToggleVisual(fxToggle, SETTINGS.fx);
  updateToggleVisual(animationsToggle, SETTINGS.animations);

  speedButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.speed === SETTINGS.speed);
  });

  closeButtons.forEach(button => {
    button.addEventListener("click", () => {
      hideOverlay(button.dataset.close);
    });
  });

  musicToggle?.addEventListener("click", () => {
    const enabled = !SETTINGS.music;
    toggleMusic(enabled);
    updateToggleVisual(musicToggle, enabled);
  });

  sfxToggle?.addEventListener("click", () => {
    SETTINGS.sfx = !SETTINGS.sfx;
    saveSetting("sfx", SETTINGS.sfx);
    updateToggleVisual(sfxToggle, SETTINGS.sfx);
  });

  fxToggle?.addEventListener("click", () => {
    SETTINGS.fx = !SETTINGS.fx;
    saveSetting("fx", SETTINGS.fx);
    updateToggleVisual(fxToggle, SETTINGS.fx);

    if (SETTINGS.fx) {
      createAmbientFx();
    } else {
      document.querySelector(".ambient-fx")?.remove();
    }
  });

  animationsToggle?.addEventListener("click", () => {
    SETTINGS.animations = !SETTINGS.animations;
    saveSetting("animations", SETTINGS.animations);
    updateToggleVisual(animationsToggle, SETTINGS.animations);
  });

  speedButtons.forEach(button => {
    button.addEventListener("click", () => {
      speedButtons.forEach(btn => btn.classList.remove("active"));
      button.classList.add("active");

      localStorage.setItem("speed", button.dataset.speed || "normal");
    });
  });
}

function initMenu() {
  initAmbientMusic();
  createAmbientFx();
  bindOptionsPanel();

  const newGameBtn = document.getElementById("newGameBtn");
  const howToPlayBtn = document.getElementById("howToPlayBtn");
  const optionsBtn = document.getElementById("optionsBtn");
  const exitBtn = document.getElementById("exitBtn");

  const vsAiBtn = document.getElementById("vsAiBtn");
  const vsLocalBtn = document.getElementById("vsLocalBtn");
  const difficultyButtons = document.querySelectorAll(".difficulty-btn");

  const closeRulesBtn = document.querySelector(".close-rules-btn");
  const confirmExitBtn = document.getElementById("confirmExitBtn");

  newGameBtn?.addEventListener("click", () => {
    showOverlay("newGameOverlay");
  });

  howToPlayBtn?.addEventListener("click", () => {
    showOverlay("howToPlayOverlay");
  });

  optionsBtn?.addEventListener("click", () => {
    showOverlay("optionsOverlay");
  });

  exitBtn?.addEventListener("click", () => {
    showOverlay("exitOverlay");
  });

  vsAiBtn?.addEventListener("click", () => {
    hideOverlay("newGameOverlay");
    showOverlay("difficultyOverlay");
  });

  vsLocalBtn?.addEventListener("click", () => {
    localStorage.setItem("gameMode", "local");
    transitionToPage("game.html");
  });

  difficultyButtons.forEach(button => {
    button.addEventListener("click", () => {
      localStorage.setItem("gameMode", "ai");
      localStorage.setItem("difficulty", button.dataset.difficulty || "medium");
      transitionToPage("game.html");
    });
  });

  closeRulesBtn?.addEventListener("click", () => {
    hideOverlay("howToPlayOverlay");
  });

  confirmExitBtn?.addEventListener("click", () => {
    window.location.href = "about:blank";
  });

  document.addEventListener("click", () => {
    if (ambientMusic && ambientMusic.paused) {
      ambientMusic.play().catch(() => {});
    }
  }, { once: true });
}

function initGameOptions() {
  bindOptionsPanel();

  const gameOptionsBtn = document.getElementById("gameOptionsBtn");

  gameOptionsBtn?.addEventListener("click", () => {
    showOverlay("optionsOverlay");
  });
}

function createAmbientFx() {
  if (!SETTINGS.fx) return;
  if (document.querySelector(".ambient-fx")) return;

  const fxLayer = document.createElement("div");
  fxLayer.classList.add("ambient-fx");

  for (let i = 0; i < 28; i++) {
    const ember = document.createElement("span");
    ember.classList.add("ember");
    ember.style.left = `${Math.random() * 100}%`;
    ember.style.animationDuration = `${6 + Math.random() * 8}s`;
    ember.style.animationDelay = `${Math.random() * 8}s`;
    fxLayer.appendChild(ember);
  }

  for (let i = 0; i < 36; i++) {
    const dust = document.createElement("span");
    dust.classList.add("magic-dust");
    dust.style.left = `${Math.random() * 100}%`;
    dust.style.top = `${Math.random() * 100}%`;
    dust.style.animationDuration = `${5 + Math.random() * 7}s`;
    dust.style.animationDelay = `${Math.random() * 6}s`;
    fxLayer.appendChild(dust);
  }

  document.body.prepend(fxLayer);
}

/* =========================
   BOARD HELPERS
========================= */

function isPlayerPit(index) {
  return index >= 6 && index <= 11;
}

function isEnemyPit(index) {
  return index >= 0 && index <= 5;
}

function getOppositePit(index) {
  if (isEnemyPit(index)) return index + 6;
  if (isPlayerPit(index)) return index - 6;
  return null;
}

function getGemType(pitIndex, gemIndex) {
  return gemTypes[Math.abs(pitIndex + gemIndex) % gemTypes.length];
}

function createGem(type = "ruby") {
  const gem = document.createElement("img");
  gem.className = "gem";
  gem.src = `assets/gems/${type}.png`;
  gem.alt = type;
  return gem;
}

function getSlotElement(position) {
  if (position === "playerStore") {
    return document.getElementById("playerStore");
  }

  if (position === "enemyStore") {
    return document.getElementById("enemyStore");
  }

  return document.querySelector(`.pit[data-index="${position}"]`);
}

function getElementCenter(element) {
  const rect = element.getBoundingClientRect();

  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
}


async function animateGemMove(fromPosition, toPosition, gemType = "ruby") {
  if (!SETTINGS.animations) {
    playSfx("drop", 0.35);
    await sleep(40);
    return;
  }

  const fromElement = getSlotElement(fromPosition);
  const toElement = getSlotElement(toPosition);

  if (!fromElement || !toElement) {
    await sleep(ANIMATION.gemTravelMs);
    return;
  }

  const from = getElementCenter(fromElement);
  const to = getElementCenter(toElement);

  const movingGem = createGem(gemType);
  movingGem.classList.add("moving-gem");

  movingGem.style.left = `${from.x}px`;
  movingGem.style.top = `${from.y}px`;

  document.body.appendChild(movingGem);

  playSfx("drop", 0.35);

  movingGem.animate(
    [
      {
        transform: "translate(-50%, -50%) scale(1)",
        left: `${from.x}px`,
        top: `${from.y}px`,
        opacity: 0.95
      },
      {
        transform: "translate(-50%, -90%) scale(1.15)",
        left: `${(from.x + to.x) / 2}px`,
        top: `${Math.min(from.y, to.y) - 80}px`,
        opacity: 1
      },
      {
        transform: "translate(-50%, -50%) scale(0.9)",
        left: `${to.x}px`,
        top: `${to.y}px`,
        opacity: 0.9
      }
    ],
    {
      duration: ANIMATION.gemTravelMs,
      easing: "cubic-bezier(0.22, 0.8, 0.25, 1)"
    }
  );

  await sleep(ANIMATION.gemTravelMs);
  movingGem.remove();
}

function isSideEmpty(side) {
  const pits = side === "player"
    ? gameState.pits.slice(6, 12)
    : gameState.pits.slice(0, 6);

  return pits.every(count => count === 0);
}

function renderStore(storeElement, count) {
  if (!storeElement) return;

  storeElement.innerHTML = "";

  const gemsContainer = document.createElement("div");
  gemsContainer.classList.add("store-gems");

  const visibleGems = Math.min(count, 8);

  for (let i = 0; i < visibleGems; i++) {
    gemsContainer.appendChild(createGem(gemTypes[i % gemTypes.length]));
  }

  const counter = document.createElement("div");
  counter.classList.add("store-count");
  counter.textContent = count;

  storeElement.appendChild(gemsContainer);
  storeElement.appendChild(counter);
}

function createPit(stoneCount, pitIndex) {
  const pit = document.createElement("button");
  pit.classList.add("pit");
  pit.dataset.index = pitIndex;

  const isActive =
    !gameState.locked &&
    !gameState.gameOver &&
    (
      (gameState.currentTurn === "player" && isPlayerPit(pitIndex)) ||
      (gameState.currentTurn === "enemy" && GAME_MODE === "local" && isEnemyPit(pitIndex))
    );

  if (isActive) pit.classList.add("active-pit");
  if (stoneCount === 0) pit.classList.add("empty");

  const gemsContainer = document.createElement("div");
  gemsContainer.classList.add("gems");

  const visibleGems = Math.min(stoneCount, 6);

  for (let i = 0; i < visibleGems; i++) {
    gemsContainer.appendChild(createGem(getGemType(pitIndex, i)));
  }

  const counter = document.createElement("span");
  counter.classList.add("pit-count");
  counter.textContent = stoneCount;

  pit.appendChild(gemsContainer);
  pit.appendChild(counter);

  pit.addEventListener("click", () => {
    handlePitClick(pitIndex);
  });

  return pit;
}

function renderDuelists() {
  const enemyPortrait = document.getElementById("enemyPortrait");
  const enemyDuelistName = document.getElementById("enemyDuelistName");
  const enemyDuelist = document.getElementById("enemyDuelist");
  const playerDuelist = document.getElementById("playerDuelist");

  if (!enemyPortrait || !enemyDuelistName) return;

  const playerPortrait = playerDuelist?.querySelector("img");
  const playerName = playerDuelist?.querySelector(".duelist-name");

  const opponents = {
    easy: {
      name: "Aprendiz Arcano",
      image: "assets/characters/aprendiz-arcano.png"
    },
    medium: {
      name: "Hechicero del Círculo",
      image: "assets/characters/hechicero-del-circulo.png"
    },
    hard: {
      name: "Archimago Eterno",
      image: "assets/characters/archimago-eterno.png"
    }
  };

  const opponent = opponents[AI_DIFFICULTY] || opponents.medium;

  enemyPortrait.src = opponent.image;
  enemyPortrait.alt = opponent.name;
  enemyDuelistName.textContent = opponent.name;

  if (GAME_MODE === "local") {
    enemyPortrait.src = "assets/characters/player2.png";
    enemyPortrait.alt = "Jugador 2";
    enemyDuelistName.textContent = "Jugador 2";

    if (playerPortrait) playerPortrait.src = "assets/characters/player.png";
    if (playerName) playerName.textContent = "Jugador 1";
  } else {
    if (playerPortrait) playerPortrait.src = "assets/characters/player.png";
    if (playerName) playerName.textContent = "Campeón Arcano";
  }

  enemyDuelist?.classList.toggle("active-duelist", gameState.currentTurn === "enemy");
  playerDuelist?.classList.toggle("active-duelist", gameState.currentTurn === "player");
}

function renderBoard() {
  const topRow = document.getElementById("topRow");
  const bottomRow = document.getElementById("bottomRow");
  const enemyStore = document.getElementById("enemyStore");
  const playerStore = document.getElementById("playerStore");
  const enemyLabel = document.getElementById("enemyLabel");
  const playerLabel = document.getElementById("playerLabel");

  if (!topRow || !bottomRow) return;

  topRow.innerHTML = "";
  bottomRow.innerHTML = "";

  for (let i = 0; i < 6; i++) {
    topRow.appendChild(createPit(gameState.pits[i], i));
  }

  for (let i = 6; i < 12; i++) {
    bottomRow.appendChild(createPit(gameState.pits[i], i));
  }

  renderStore(enemyStore, gameState.enemyStore);
  renderStore(playerStore, gameState.playerStore);

  enemyLabel?.classList.toggle("active-turn", gameState.currentTurn === "enemy");
  playerLabel?.classList.toggle("active-turn", gameState.currentTurn === "player");

  renderDuelists();
}

function showEndOverlay(result, title, message) {
  const overlay = document.createElement("div");
  overlay.classList.add("end-overlay");

  overlay.innerHTML = `
    <div class="end-panel">
      <h2 class="end-title ${result}">${title}</h2>

      <div class="end-score">
        Rival ${gameState.enemyStore} · Jugador ${gameState.playerStore}
      </div>

      <p class="end-message">${message}</p>

      <div class="end-actions">
        <button class="end-button" id="restartGameBtn">Nueva partida</button>
        <button class="end-button" id="backToMenuBtn">Menú</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  requestAnimationFrame(() => {
    overlay.classList.add("show");
  });

  document.getElementById("restartGameBtn")?.addEventListener("click", () => {
    window.location.reload();
  });

  document.getElementById("backToMenuBtn")?.addEventListener("click", () => {
    transitionToPage("index.html");
  });
}

function finishGame() {
  const enemyRemaining = gameState.pits
    .slice(0, 6)
    .reduce((sum, value) => sum + value, 0);

  const playerRemaining = gameState.pits
    .slice(6, 12)
    .reduce((sum, value) => sum + value, 0);

  gameState.enemyStore += enemyRemaining;
  gameState.playerStore += playerRemaining;

  gameState.pits = gameState.pits.map(() => 0);
  gameState.gameOver = true;
  gameState.locked = true;

  renderBoard();

  let result = "draw";
  let title = "Empate";
  let message = "El equilibrio arcano permanece intacto.";

  if (gameState.playerStore > gameState.enemyStore) {
    playSfx("victory", 0.75);
    result = "victory";
    title = "Victoria";
    message = "Has dominado el tablero y reclamado el poder arcano.";
  } else if (gameState.enemyStore > gameState.playerStore) {
    playSfx("defeat", 0.75);
    result = "defeat";
    title = "Derrota";
    message = "El rival se impuso en el duelo.";
  }

  showEndOverlay(result, title, message);
}

function checkGameOver() {
  if (isSideEmpty("player") || isSideEmpty("enemy")) {
    finishGame();
    return true;
  }

  return false;
}

function captureIfPossible(lastPosition, side, previousPits) {
  if (typeof lastPosition !== "number") return false;

  const landedOnOwnSide =
    (side === "player" && isPlayerPit(lastPosition)) ||
    (side === "enemy" && isEnemyPit(lastPosition));

  if (!landedOnOwnSide) return false;
  if (previousPits[lastPosition] !== 0) return false;

  const oppositePit = getOppositePit(lastPosition);
  const oppositeGems = gameState.pits[oppositePit];

  if (oppositeGems === 0) return false;

  const captured = oppositeGems + 1;

  gameState.pits[lastPosition] = 0;
  gameState.pits[oppositePit] = 0;

  if (side === "player") {
    gameState.playerStore += captured;
    setMessage(`Has capturado ${captured} gemas del enemigo.`);
  } else {
    gameState.enemyStore += captured;
    setMessage(`El rival capturó ${captured} gemas.`);
  }

  playSfx("capture", 0.65);
  return true;
}

function simulateMove(pitIndex) {
  const side = isPlayerPit(pitIndex) ? "player" : "enemy";
  const simulatedPits = [...gameState.pits];
  const previousPits = [...gameState.pits];

  let simulatedPlayerStore = gameState.playerStore;
  let simulatedEnemyStore = gameState.enemyStore;

  let gems = simulatedPits[pitIndex];
  simulatedPits[pitIndex] = 0;

  let routeIndex = route.indexOf(pitIndex);
  let lastPosition = null;

  while (gems > 0) {
    routeIndex = (routeIndex + 1) % route.length;
    const position = route[routeIndex];

    if (position === "playerStore" && side !== "player") continue;
    if (position === "enemyStore" && side !== "enemy") continue;

    if (position === "playerStore") {
      simulatedPlayerStore++;
    } else if (position === "enemyStore") {
      simulatedEnemyStore++;
    } else {
      simulatedPits[position]++;
    }

    gems--;
    lastPosition = position;
  }

  const extraTurn =
    (side === "player" && lastPosition === "playerStore") ||
    (side === "enemy" && lastPosition === "enemyStore");

  let capture = false;
  let capturedAmount = 0;

  if (typeof lastPosition === "number") {
    const landedOnOwnSide =
      (side === "player" && isPlayerPit(lastPosition)) ||
      (side === "enemy" && isEnemyPit(lastPosition));

    if (landedOnOwnSide && previousPits[lastPosition] === 0) {
      const oppositePit = getOppositePit(lastPosition);
      const oppositeGems = simulatedPits[oppositePit];

      if (oppositeGems > 0) {
        capture = true;
        capturedAmount = oppositeGems + 1;

        simulatedPits[lastPosition] = 0;
        simulatedPits[oppositePit] = 0;

        if (side === "player") {
          simulatedPlayerStore += capturedAmount;
        } else {
          simulatedEnemyStore += capturedAmount;
        }
      }
    }
  }

  return {
    pits: simulatedPits,
    playerStore: simulatedPlayerStore,
    enemyStore: simulatedEnemyStore,
    lastPosition,
    extraTurn,
    capture,
    capturedAmount
  };
}

function getPlayerThreatAfterMove(simulatedPits) {
  let threat = 0;

  for (let pit = 6; pit <= 11; pit++) {
    if (simulatedPits[pit] === 0) continue;

    const result = simulateVirtualPlayerMove(pit, simulatedPits);

    if (result.capture) {
      threat = Math.max(threat, result.capturedAmount);
    }
  }

  return threat;
}

function simulateVirtualPlayerMove(pitIndex, basePits) {
  const simulatedPits = [...basePits];
  const previousPits = [...basePits];

  let gems = simulatedPits[pitIndex];
  simulatedPits[pitIndex] = 0;

  let routeIndex = route.indexOf(pitIndex);
  let lastPosition = null;

  while (gems > 0) {
    routeIndex = (routeIndex + 1) % route.length;
    const position = route[routeIndex];

    if (position === "enemyStore") continue;

    if (typeof position === "number") {
      simulatedPits[position]++;
    }

    gems--;
    lastPosition = position;
  }

  let capture = false;
  let capturedAmount = 0;

  if (typeof lastPosition === "number" && isPlayerPit(lastPosition)) {
    if (previousPits[lastPosition] === 0) {
      const oppositePit = getOppositePit(lastPosition);
      const oppositeGems = simulatedPits[oppositePit];

      if (oppositeGems > 0) {
        capture = true;
        capturedAmount = oppositeGems + 1;
      }
    }
  }

  return {
    capture,
    capturedAmount
  };
}

function scoreHardMove(pitIndex) {
  const result = simulateMove(pitIndex);

  let score = 0;

  const storeGain = result.enemyStore - gameState.enemyStore;
  score += storeGain * 12;

  if (result.extraTurn) {
    score += 35;
  }

  if (result.capture) {
    score += 25 + result.capturedAmount * 8;
  }

  const enemySideGems = result.pits
    .slice(0, 6)
    .reduce((sum, value) => sum + value, 0);

  const playerSideGems = result.pits
    .slice(6, 12)
    .reduce((sum, value) => sum + value, 0);

  score += enemySideGems * 1.2;
  score -= playerSideGems * 0.6;

  const playerThreat = getPlayerThreatAfterMove(result.pits);
  score -= playerThreat * 10;

  return score;
}

function chooseEnemyMove(validMoves) {
  if (AI_DIFFICULTY === "easy") {
    return validMoves[Math.floor(Math.random() * validMoves.length)];
  }

  if (AI_DIFFICULTY === "medium") {
    for (const pit of validMoves) {
      const result = simulateMove(pit);
      if (result.extraTurn) return pit;
    }

    for (const pit of validMoves) {
      const result = simulateMove(pit);
      if (result.capture) return pit;
    }

    return validMoves[Math.floor(Math.random() * validMoves.length)];
  }

  let bestMove = validMoves[0];
  let bestScore = -Infinity;

  for (const pit of validMoves) {
    const score = scoreHardMove(pit);

    if (score > bestScore) {
      bestScore = score;
      bestMove = pit;
    }
  }

  return bestMove;
}

async function enemyMove() {
  if (gameState.gameOver) return;

  const validMoves = [0, 1, 2, 3, 4, 5].filter(
    pit => gameState.pits[pit] > 0
  );

  if (validMoves.length === 0) {
    checkGameOver();
    return;
  }

  const chosenPit = chooseEnemyMove(validMoves);

  setMessage("El rival contempla su siguiente jugada...");
  renderBoard();

  await sleep(ANIMATION.rivalMessageMs);
  await makeMove(chosenPit);
}

function handlePitClick(pitIndex) {
  if (gameState.locked || gameState.gameOver) return;

  if (GAME_MODE === "ai") {
    if (gameState.currentTurn !== "player") return;
    if (!isPlayerPit(pitIndex)) return;
  }

  if (GAME_MODE === "local") {
    const invalidMove =
      (gameState.currentTurn === "player" && !isPlayerPit(pitIndex)) ||
      (gameState.currentTurn === "enemy" && !isEnemyPit(pitIndex));

    if (invalidMove) return;
  }

  if (gameState.pits[pitIndex] === 0) {
    setMessage("Ese pozo está vacío.");
    return;
  }

  makeMove(pitIndex);
}

async function makeMove(pitIndex) {
  if (gameState.gameOver) return;

  gameState.locked = true;

  const side = isPlayerPit(pitIndex) ? "player" : "enemy";
  const previousPits = [...gameState.pits];

  let gems = gameState.pits[pitIndex];
  gameState.pits[pitIndex] = 0;

  renderBoard();

  let routeIndex = route.indexOf(pitIndex);
  let lastPosition = null;
  let fromPosition = pitIndex;
  let gemIndex = 0;

  while (gems > 0) {
    routeIndex = (routeIndex + 1) % route.length;
    const position = route[routeIndex];

    if (position === "playerStore" && side !== "player") continue;
    if (position === "enemyStore" && side !== "enemy") continue;

    const gemType = getGemType(pitIndex, gemIndex);

    await animateGemMove(fromPosition, position, gemType);

    if (position === "playerStore") {
      gameState.playerStore++;
    } else if (position === "enemyStore") {
      gameState.enemyStore++;
    } else {
      gameState.pits[position]++;
    }

    renderBoard();

    gems--;
    gemIndex++;
    lastPosition = position;
    fromPosition = position;

    await sleep(ANIMATION.afterDropMs);
  }

  const captured = captureIfPossible(lastPosition, side, previousPits);
  renderBoard();

  if (captured) {
    await sleep(ANIMATION.afterCaptureMs);
  }

  if (checkGameOver()) return;

  const extraTurn =
    (side === "player" && lastPosition === "playerStore") ||
    (side === "enemy" && lastPosition === "enemyStore");

  if (extraTurn) {
    playSfx("extraTurn", 0.6);
    gameState.currentTurn = side;

    if (side === "player") {
      setMessage("Tu última gema cayó en tu Mancala. Juegas otra vez.");
      gameState.locked = false;
    } else {
      setMessage("El rival invoca un turno adicional...");

      if (GAME_MODE === "ai") {
        await sleep(ANIMATION.rivalThinkMs);
        await enemyMove();
      } else {
        gameState.locked = false;
      }
    }

    renderBoard();
    return;
  }

  gameState.currentTurn = side === "player" ? "enemy" : "player";
  renderBoard();

  if (GAME_MODE === "ai" && gameState.currentTurn === "enemy") {
    setMessage("El rival prepara su jugada...");
    await sleep(ANIMATION.rivalThinkMs);
    await enemyMove();
    return;
  }

  if (GAME_MODE === "ai") {
    setMessage("Tu turno. Elige un pozo de tu fila.");
  } else {
    setMessage(gameState.currentTurn === "player" ? "Turno del Jugador 1." : "Turno del Jugador 2.");
  }

  gameState.locked = false;
}

function initPage() {
  const isMenu = document.getElementById("newGameBtn");
  const isGame = document.getElementById("topRow");

  if (isMenu) {
    initMenu();
    return;
  }

  if (!isGame) return;

  renderBoard();
  setMessage("Tu turno. Elige un pozo de tu fila.");
  initAmbientMusic();
  createAmbientFx();
  initGameOptions();

  const backMenuBtn = document.getElementById("backMenuBtn");

  backMenuBtn?.addEventListener("click", () => {
    transitionToPage("index.html");
  });

  document.addEventListener("click", () => {
    if (ambientMusic && ambientMusic.paused) {
      ambientMusic.play().catch(() => {});
    }
  }, { once: true });
}

document.addEventListener("DOMContentLoaded", initPage);