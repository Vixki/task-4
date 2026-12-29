const moves = [
  { id: crypto.randomUUID(), name: "Rock", img: "./static/img/stone.png" },
  { id: crypto.randomUUID(), name: "Scissors", img: "./static/img/scissors.png" },
  { id: crypto.randomUUID(), name: "Paper", img: "./static/img/paper.png" },
];

const resultTexts = {
  win: "You win!",
  lose: "You lose",
  draw: "Draw!",
};

let computersMove;
let key;
const timerIds = [];

const movesList = document.getElementById("moves-list");
const hmacWrapper = document.getElementById("hmac-wrapper");
const hmacMove = document.getElementById("hmac-move");
const hmacKey = document.getElementById("hmac-key");
const resultContainer = document.getElementById("game-result");
const restartBtn = document.getElementById("restart-btn");
const settingsModal = document.getElementById("settings");
const settingsList = document.getElementById("settings-list");
const addMoveBtn = document.getElementById("add-move");
const warningText = document.getElementById("warning-text");

function getRandomMove(moves) {
  const index = Math.floor(Math.random() * moves.length);
  return moves[index];
}

function checkResult(usersMoveId, computersMoveId, moves) {
  const idxUsersMove = moves.findIndex((move) => move.id === usersMoveId);
  const idxComputersMove = moves.findIndex((move) => move.id === computersMoveId);
  const quantityOfWins = (moves.length - 1) / 2;
  const steps = (idxComputersMove - idxUsersMove + moves.length) % moves.length;

  if (steps === 0) return "draw";
  return steps <= quantityOfWins ? "win" : "lose";
}

function findLosers(curMove, moves) {
  const idxCurMove = moves.findIndex((move) => move.id === curMove.id);
  const losers = [];
  for (let i = 1; i <= (moves.length - 1) / 2; i++) {
    const loser = idxCurMove + i <= moves.length - 1 ? moves[idxCurMove + i] : moves[idxCurMove + i - moves.length];
    losers.push(loser.name);
  }
  return losers;
}

function generateName(moves) {
  let uniqueName;
  do {
    uniqueName = fantastical.elf("male");
  } while (moves.some((move) => move.name === uniqueName));

  return uniqueName;
}

function toHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function createKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toHex(bytes);
}

async function createHmac(key, message) {
  const encoder = new TextEncoder();
  const secret = await crypto.subtle.importKey("raw", encoder.encode(key), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const result = await crypto.subtle.sign("HMAC", secret, encoder.encode(message));
  return toHex(new Uint8Array(result));
}

function renderMoves(container, moves, createFn) {
  container.replaceChildren();
  moves.forEach((move) => {
    container.append(createFn(move, moves));
  });
}

function createMove(move) {
  const cardWrapper = document.createElement("div");
  cardWrapper.classList.add("col");

  const card = document.createElement("button");
  card.classList.add("card", "h-100", "p-0", "text-bg-secondary", "move-card");
  card.style = "width: 9rem;";
  card.type = "button";
  card.dataset.id = move.id;

  card.addEventListener("click", () => {
    card.classList.add("users-move");
    document.querySelectorAll(".move-card").forEach((move) => (move.disabled = true));
    timerIds.push(
      setTimeout(() => {
        showComputersMove(computersMove);
        showHmacKeys(computersMove, key);
      }, 700)
    );
    timerIds.push(
      setTimeout(() => {
        showResult(checkResult(move.id, computersMove.id, moves));
      }, 1400)
    );
    timerIds.push(
      setTimeout(() => {
        restartBtn.classList.add("btn-outline-light", "play-again-big");
      }, 2000)
    );
  });

  const cardBody = document.createElement("span");
  cardBody.classList.add(
    "card-body",
    "d-flex",
    "flex-column",
    "justify-content-between",
    "align-items-center",
    "gap-3"
  );

  const cardImage = document.createElement("img");
  cardImage.classList.add("card-img-top");
  cardImage.src = move.img;
  cardImage.alt = "";

  const cardTitle = document.createElement("span");
  cardTitle.classList.add("h5", "mb-0", "text-break");
  cardTitle.textContent = move.name;

  cardBody.append(cardImage, cardTitle);
  card.append(cardBody);
  cardWrapper.append(card);

  return cardWrapper;
}

function createSettingsMove(curMove, moves) {
  const row = document.createElement("div");
  row.classList.add("mb-3");

  const inputGroup = document.createElement("div");
  inputGroup.classList.add("input-group");

  const handle = document.createElement("span");
  handle.classList.add("input-group-text", "move-handle");
  const handleIcon = document.createElement("i");
  handleIcon.classList.add("bi", "bi-grip-vertical");

  handle.append(handleIcon);

  const nameInput = document.createElement("input");
  nameInput.classList.add("form-control");
  nameInput.type = "text";
  nameInput.setAttribute("aria-label", "Move name");
  nameInput.value = curMove.name;
  nameInput.addEventListener("change", () => {
    const newName = nameInput.value.trim();
    const isTaken = moves.some((move) => move.id !== curMove.id && move.name === newName);
    if (newName !== "" && !isTaken) curMove.name = newName;
    nameInput.value = curMove.name;
    updateLosersTexts(moves);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.classList.add("btn", "btn-outline-danger");
  deleteBtn.type = "button";
  deleteBtn.setAttribute("aria-label", "Delete move");
  const deleteIcon = document.createElement("i");
  deleteIcon.classList.add("bi", "bi-trash");

  deleteBtn.append(deleteIcon);
  deleteBtn.addEventListener("click", () => {
    const idxMove = moves.findIndex((move) => move.id === curMove.id);
    if (idxMove !== -1) {
      moves.splice(idxMove, 1);
      renderMoves(settingsList, moves, createSettingsMove);
    }
  });

  const losersText = document.createElement("p");
  losersText.classList.add("form-text", "mb-0");

  const losers = findLosers(curMove, moves);

  losersText.textContent = `beats ${losers.join(", ")}`;

  inputGroup.append(handle);
  inputGroup.append(nameInput);
  inputGroup.append(deleteBtn);

  row.append(inputGroup);
  row.append(losersText);

  return row;
}

function updateLosersTexts(moves) {
  const losersTexts = settingsList.querySelectorAll(".form-text");

  moves.forEach((move, index) => {
    const losers = findLosers(move, moves);
    losersTexts[index].textContent = `beats ${losers.join(", ")}`;
  });
}

function showComputersMove(move) {
  const computersMoveCard = document.querySelector(`[data-id="${move.id}"]`);
  computersMoveCard.classList.add("computers-move");
}

function showResult(result) {
  const resultText = document.createElement("span");
  resultText.classList.add("result-text", result);
  resultText.textContent = resultTexts[result];

  resultContainer.replaceChildren(resultText);
}

function showHmacKeys(move, key) {
  hmacKey.textContent = key;
  hmacMove.textContent = move.name;
}

async function startGame() {
  computersMove = getRandomMove(moves);

  key = createKey();

  const hmac = await createHmac(key, computersMove.name);

  hmacWrapper.textContent = hmac;
}

function restartGame() {
  timerIds.forEach((timer) => clearTimeout(timer));
  timerIds.length = 0;

  resultContainer.textContent = "Choose your move";

  document.querySelectorAll(".move-card").forEach((move) => {
    move.disabled = false;
    move.classList.remove("computers-move", "users-move");
  });

  hmacKey.textContent = "";
  hmacMove.textContent = "";

  hmacWrapper.textContent = "";

  restartBtn.classList.remove("btn-outline-light", "play-again-big");
  startGame();
}

function addNewMove(moves) {
  const newMove = { id: crypto.randomUUID(), name: generateName(moves), img: "./static/img/dice.png" };
  moves.push(newMove);
  renderMoves(settingsList, moves, createSettingsMove);
}

restartBtn.addEventListener("click", () => restartGame());

addMoveBtn.addEventListener("click", () => {
  addNewMove(moves);
});

settingsModal.addEventListener("hide.bs.modal", (e) => {
  if (moves.length < 3 || moves.length % 2 === 0) {
    warningText.classList.remove("text-body-secondary");
    warningText.classList.add("text-danger");
    e.preventDefault();
    return;
  }
  warningText.classList.remove("text-danger");
  warningText.classList.add("text-body-secondary");
  document.activeElement.blur();
});

settingsModal.addEventListener("hidden.bs.modal", () => {
  renderMoves(movesList, moves, createMove);
  restartGame();
});

new bootstrap.Tooltip(document.querySelector(".info-hmac"));

new Sortable(settingsList, {
  handle: ".move-handle",
  animation: 150,
  ghostClass: "opacity-50",
  forceFallback: true,
  onEnd: (event) => {
    const draggedMove = moves.splice(event.oldIndex, 1);
    moves.splice(event.newIndex, 0, draggedMove[0]);
    updateLosersTexts(moves);
  },
});

renderMoves(movesList, moves, createMove);
renderMoves(settingsList, moves, createSettingsMove);
startGame();
