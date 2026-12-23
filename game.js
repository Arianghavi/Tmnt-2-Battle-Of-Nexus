const GRID_SIZE = 8;

const heroes = [
  { id: "leo", name: "Leon", initial: "L", color: "#67a9a4", hp: 12, maxHp: 12, attack: 4, x: 1, y: 6, team: "hero" },
  { id: "raph", name: "Rex", initial: "R", color: "#cf6857", hp: 14, maxHp: 14, attack: 5, x: 0, y: 7, team: "hero" },
  { id: "don", name: "Dex", initial: "D", color: "#769dc8", hp: 10, maxHp: 10, attack: 4, x: 2, y: 7, team: "hero" },
  { id: "mik", name: "Miko", initial: "M", color: "#e2a84f", hp: 11, maxHp: 11, attack: 4, x: 1, y: 7, team: "hero" },
];

const enemies = [
  { id: "foot1", name: "Void Scout", initial: "V", color: "#796580", hp: 8, maxHp: 8, attack: 3, x: 6, y: 1, team: "enemy" },
  { id: "foot2", name: "Void Scout", initial: "V", color: "#796580", hp: 8, maxHp: 8, attack: 3, x: 7, y: 0, team: "enemy" },
  { id: "foot3", name: "Void Brute", initial: "B", color: "#9a5d65", hp: 12, maxHp: 12, attack: 4, x: 5, y: 0, team: "enemy" },
];

let units = [];
let selectedId = null;
let mode = null;
let actedIds = new Set();
let round = 1;
let busy = false;

const arena = document.querySelector("#arena");
const heroRoster = document.querySelector("#heroRoster");
const message = document.querySelector("#message");
const roundLabel = document.querySelector("#roundLabel");
const turnLabel = document.querySelector("#turnLabel");
const selectedName = document.querySelector("#selectedName");
const selectedStats = document.querySelector("#selectedStats");
const moveButton = document.querySelector("#moveButton");
const attackButton = document.querySelector("#attackButton");
const waitButton = document.querySelector("#waitButton");
const overlay = document.querySelector("#victoryOverlay");
const victoryTitle = document.querySelector("#victoryTitle");
const victoryText = document.querySelector("#victoryText");
const restartButton = document.querySelector("#restartButton");

function resetGame() {
  units = [...heroes, ...enemies].map((unit) => ({ ...unit }));
  selectedId = null;
  mode = null;
  actedIds = new Set();
  round = 1;
  busy = false;
  overlay.hidden = true;
  render();
  setMessage("Select a hero to begin.");
  roundLabel.textContent = "Round 1";
  turnLabel.textContent = "Your Turn";
}

function getUnit(id) {
  return units.find((unit) => unit.id === id);
}

function aliveUnits(team) {
  return units.filter((unit) => unit.team === team && unit.hp > 0);
}

function isOccupied(x, y, ignoreId = null) {
  return units.some((unit) => unit.hp > 0 && unit.id !== ignoreId && unit.x === x && unit.y === y);
}

function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function render() {
  arena.innerHTML = "";

  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.dataset.x = x;
      tile.dataset.y = y;

      const unit = units.find((item) => item.hp > 0 && item.x === x && item.y === y);
      if (unit) {
        const piece = document.createElement("div");
        piece.className = `unit ${unit.team === "enemy" ? "enemy" : ""}${unit.id === selectedId ? " selected" : ""}`;
        piece.style.setProperty("--unit-color", unit.color);
        piece.textContent = unit.initial;

        const hp = document.createElement("span");
        hp.className = "unit-hp";
        hp.textContent = unit.hp;
        piece.append(hp);
        tile.append(piece);
      }

      if (mode === "move" && selectedId) {
        const selected = getUnit(selectedId);
        if (distance(selected, { x, y }) <= 3 && !isOccupied(x, y, selectedId)) {
          tile.classList.add("move-option");
        }
      }

      if (mode === "attack" && selectedId) {
        const selected = getUnit(selectedId);
        const target = units.find((item) => item.hp > 0 && item.team === "enemy" && item.x === x && item.y === y);
        if (target && distance(selected, target) <= 2) {
          tile.classList.add("attack-option");
        }
      }

      tile.addEventListener("click", () => handleTileClick(x, y));
      arena.append(tile);
    }
  }

  renderRoster();
  renderSelected();
}

function renderRoster() {
  heroRoster.innerHTML = "";
  aliveUnits("hero").concat(units.filter((unit) => unit.team === "hero" && unit.hp <= 0)).forEach((unit) => {
    const card = document.createElement("div");
    card.className = `roster-card${unit.id === selectedId ? " active" : ""}${unit.hp <= 0 ? " down" : ""}`;
    card.innerHTML = `
      <div class="mini-avatar" style="--unit-color:${unit.color}">${unit.initial}</div>
      <div class="roster-info">
        <strong>${unit.name}</strong>
        <div class="health-track"><i style="width:${(unit.hp / unit.maxHp) * 100}%"></i></div>
      </div>
    `;
    card.addEventListener("click", () => selectHero(unit.id));
    heroRoster.append(card);
  });
}

function renderSelected() {
  const unit = getUnit(selectedId);
  if (!unit || unit.team !== "hero" || unit.hp <= 0) {
    selectedName.textContent = "No Hero Selected";
    selectedStats.innerHTML = "";
    moveButton.disabled = true;
    attackButton.disabled = true;
    waitButton.disabled = true;
    return;
  }

  selectedName.textContent = unit.name;
  selectedStats.innerHTML = `
    <div class="stat">Health<strong>${unit.hp}/${unit.maxHp}</strong></div>
    <div class="stat">Attack<strong>${unit.attack}</strong></div>
  `;
  const hasActed = actedIds.has(unit.id);
  moveButton.disabled = hasActed || busy;
  attackButton.disabled = hasActed || busy;
  waitButton.disabled = hasActed || busy;
  moveButton.classList.toggle("active", mode === "move");
  attackButton.classList.toggle("active", mode === "attack");
}

function selectHero(id) {
  if (busy) return;
  const unit = getUnit(id);
  if (!unit || unit.team !== "hero" || unit.hp <= 0 || actedIds.has(id)) {
    if (actedIds.has(id)) setMessage(`${unit.name} has already acted.`);
    return;
  }
  selectedId = id;
  mode = null;
  setMessage(`${unit.name} selected. Choose Move or Attack.`);
  render();
}

function setMessage(text) {
  message.textContent = text;
}

function handleTileClick(x, y) {
  if (busy) return;

  const clickedUnit = units.find((unit) => unit.hp > 0 && unit.x === x && unit.y === y);
  if (clickedUnit?.team === "hero") {
    selectHero(clickedUnit.id);
    return;
  }

  if (!selectedId) {
    setMessage("Select a hero first.");
    return;
  }

  const selected = getUnit(selectedId);
  if (mode === "move" && !clickedUnit) {
    if (distance(selected, { x, y }) <= 3) {
      selected.x = x;
      selected.y = y;
      mode = null;
      setMessage(`${selected.name} moved. You may now Attack or Wait.`);
      render();
    }
    return;
  }

  if (mode === "attack" && clickedUnit?.team === "enemy" && distance(selected, clickedUnit) <= 2) {
    clickedUnit.hp = Math.max(0, clickedUnit.hp - selected.attack);
    actedIds.add(selected.id);
    mode = null;
    setMessage(`${selected.name} dealt ${selected.attack} damage to ${clickedUnit.name}.`);
    selectedId = null;
    render();
    checkBattleEnd();
    if (!overlay.hidden) return;
    if (actedIds.size >= aliveUnits("hero").length) {
      window.setTimeout(runEnemyTurn, 500);
    }
  }
}

function checkBattleEnd() {
  if (!aliveUnits("enemy").length) {
    victoryTitle.textContent = "Victory!";
    victoryText.textContent = `The Nexus is secure after ${round} round${round === 1 ? "" : "s"}.`;
    overlay.hidden = false;
  } else if (!aliveUnits("hero").length) {
    victoryTitle.textContent = "Defeat";
    victoryText.textContent = "The void forces took the Nexus. Rally and try again.";
    overlay.hidden = false;
  }
}

function runEnemyTurn() {
  busy = true;
  turnLabel.textContent = "Enemy Turn";
  setMessage("Void forces are moving...");
  render();

  const enemiesAlive = aliveUnits("enemy");
  let index = 0;

  function enemyAction() {
    if (index >= enemiesAlive.length || !aliveUnits("hero").length) {
      finishEnemyTurn();
      return;
    }

    const enemy = enemiesAlive[index];
    index += 1;
    const target = aliveUnits("hero").sort((a, b) => distance(enemy, a) - distance(enemy, b))[0];

    if (distance(enemy, target) <= 2) {
      target.hp = Math.max(0, target.hp - enemy.attack);
      setMessage(`${enemy.name} struck ${target.name} for ${enemy.attack} damage.`);
    } else {
      const directions = [
        { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }
      ];
      directions.sort((a, b) => {
        const da = Math.abs(enemy.x + a.x - target.x) + Math.abs(enemy.y + a.y - target.y);
        const db = Math.abs(enemy.x + b.x - target.x) + Math.abs(enemy.y + b.y - target.y);
        return da - db;
      });
      for (const direction of directions) {
        const nx = enemy.x + direction.x;
        const ny = enemy.y + direction.y;
        if (nx >= 0 && ny >= 0 && nx < GRID_SIZE && ny < GRID_SIZE && !isOccupied(nx, ny, enemy.id)) {
          enemy.x = nx;
          enemy.y = ny;
          break;
        }
      }
      setMessage(`${enemy.name} advanced toward ${target.name}.`);
    }

    render();
    checkBattleEnd();
    if (!overlay.hidden) return;
    window.setTimeout(enemyAction, 650);
  }

  enemyAction();
}

function finishEnemyTurn() {
  busy = false;
  actedIds.clear();
  round += 1;
  roundLabel.textContent = `Round ${round}`;
  turnLabel.textContent = "Your Turn";
  selectedId = null;
  mode = null;
  setMessage("Your turn. Select a hero.");
  render();
}

moveButton.addEventListener("click", () => {
  if (moveButton.disabled) return;
  mode = mode === "move" ? null : "move";
  setMessage(mode ? "Choose a highlighted tile." : "Move cancelled.");
  render();
});

attackButton.addEventListener("click", () => {
  if (attackButton.disabled) return;
  mode = mode === "attack" ? null : "attack";
  setMessage(mode ? "Choose a red-highlighted enemy." : "Attack cancelled.");
  render();
});

waitButton.addEventListener("click", () => {
  if (!selectedId || waitButton.disabled) return;
  const unit = getUnit(selectedId);
  actedIds.add(unit.id);
  selectedId = null;
  mode = null;
  setMessage(`${unit.name} is waiting.`);
  render();
  if (actedIds.size >= aliveUnits("hero").length) {
    window.setTimeout(runEnemyTurn, 400);
  }
});

restartButton.addEventListener("click", resetGame);

resetGame();
