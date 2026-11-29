
const MOLE_PATH = "assets/sprites/moles/";

const MOLE_FRAMES = [
  "mole_01_emerge_start.png",
  "mole_02_head_rising.png",
  "mole_03_eyes_visible.png",
  "mole_04_nose_visible.png",
  "mole_05_fully_emerged.png",
  "mole_06_surprised.png",
  "mole_07_hit_reaction.png",
  "mole_08_stars.png",
  "mole_09_dizzy.png",
  "mole_10_retreat_start.png",
  "mole_11_head_sinking.png",
  "mole_12_retracted.png"
];

const GAME_TIME = 30;
const POINTS_PER_HIT = 10;

const holesContainer = document.getElementById("holes");
const scoreElement = document.getElementById("score");
const timeElement = document.getElementById("time");
const bestScoreElement = document.getElementById("best-score");

const startButton = document.getElementById("start-button");
const resetButton = document.getElementById("reset-button");
const messageStartButton = document.getElementById("message-start");

const gameMessage = document.getElementById("game-message");
const messageTitle = document.getElementById("message-title");
const messageText = document.getElementById("message-text");

const hammer = document.getElementById("hammer");

let score = 0;
let timeLeft = GAME_TIME;
let bestScore = 0;
let gameRunning = false;
let timerInterval = null;
let moleTimeout = null;
let activeHole = null;
let roundToken = 0;

try {
  bestScore = Number(localStorage.getItem("gardenMoleBest") || 0);
} catch (error) {
  bestScore = 0;
}

bestScoreElement.textContent = bestScore;

/* 建立 9 個地洞 */
function createHoles() {
  holesContainer.innerHTML = "";

  for (let i = 0; i < 9; i++) {
    const hole = document.createElement("button");
    hole.className = "hole";
    hole.type = "button";
    hole.setAttribute("aria-label", `地洞 ${i + 1}`);

    const moleWindow = document.createElement("span");
    moleWindow.className = "mole-window";

    const moleImage = document.createElement("img");
    moleImage.className = "mole-image";
    moleImage.alt = "";
    moleImage.draggable = false;

    moleImage.addEventListener("error", () => {
      moleImage.classList.add("image-missing");
    });

    const fallback = document.createElement("span");
    fallback.className = "fallback-mole";
    fallback.textContent = "🐹";

    moleWindow.appendChild(moleImage);
    moleWindow.appendChild(fallback);

    const dirt = document.createElement("span");
    dirt.className = "hole-dirt";

    hole.appendChild(moleWindow);
    hole.appendChild(dirt);

    hole.addEventListener("click", (event) => {
      hitMole(hole, event);
    });

    holesContainer.appendChild(hole);
  }
}

createHoles();

const allHoles = Array.from(document.querySelectorAll(".hole"));

function updateScore() {
  scoreElement.textContent = score;

  if (score > bestScore) {
    bestScore = score;
    bestScoreElement.textContent = bestScore;

    try {
      localStorage.setItem("gardenMoleBest", String(bestScore));
    } catch (error) {
      // 即使瀏覽器不允許儲存，遊戲仍然可以繼續
    }
  }
}

function updateTime() {
  timeElement.textContent = timeLeft;
}

function showMessage(title, text) {
  messageTitle.textContent = title;
  messageText.textContent = text;
  gameMessage.classList.remove("hidden");
}

function hideMessage() {
  gameMessage.classList.add("hidden");
}

function clearMoleTimers() {
  if (moleTimeout) {
    clearTimeout(moleTimeout);
    moleTimeout = null;
  }
}

function hideAllMoles() {
  allHoles.forEach((hole) => {
    hole.classList.remove("is-visible", "is-hiding", "is-hit");
  });

  activeHole = null;
}

function setMoleFrame(hole, frameIndex) {
  const image = hole.querySelector(".mole-image");

  if (!image) return;

  const safeIndex = Math.max(
    0,
    Math.min(frameIndex, MOLE_FRAMES.length - 1)
  );

  image.src = MOLE_PATH + MOLE_FRAMES[safeIndex];
}

function wait(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

/* 地鼠出現動畫 */
async function playAppearAnimation(hole, token) {
  for (let i = 0; i <= 4; i++) {
    if (!gameRunning || token !== roundToken) return;

    setMoleFrame(hole, i);
    await wait(75);
  }

  if (!gameRunning || token !== roundToken) return;

  setMoleFrame(hole, 5);
}

/* 地鼠縮回洞裡 */
async function playRetreatAnimation(hole, token) {
  if (!hole) return;

  const image = hole.querySelector(".mole-image");

  if (!image) return;

  for (let i = 9; i <= 11; i++) {
    if (token !== roundToken) return;

    setMoleFrame(hole, i);
    await wait(65);
  }

  if (token !== roundToken) return;

  hole.classList.remove("is-visible", "is-hiding", "is-hit");

  if (activeHole === hole) {
    activeHole = null;
  }
}

/* 隨機選擇地洞 */
function getRandomHole() {
  const availableHoles = allHoles.filter(
    (hole) => hole !== activeHole
  );

  const choices = availableHoles.length
    ? availableHoles
    : allHoles;

  return choices[Math.floor(Math.random() * choices.length)];
}

/* 讓地鼠出現 */
async function showMole() {
  if (!gameRunning) return;

  clearMoleTimers();

  const token = ++roundToken;
  const hole = getRandomHole();

  if (activeHole) {
    activeHole.classList.remove("is-visible");
  }

  activeHole = hole;

  hole.classList.remove("is-hit", "is-hiding");
  hole.classList.add("is-visible");

  setMoleFrame(hole, 0);

  await playAppearAnimation(hole, token);

  if (!gameRunning || token !== roundToken) return;

  // 地鼠停留一段時間，沒被點到就縮回去
  const stayTime = 900 + Math.random() * 500;

  moleTimeout = setTimeout(async () => {
    if (!gameRunning || token !== roundToken) return;

    hole.classList.remove("is-visible");
    hole.classList.add("is-hiding");

    await playRetreatAnimation(hole, token);

    if (gameRunning && token === roundToken) {
      moleTimeout = setTimeout(showMole, 250);
    }
  }, stayTime);
}

/* 槌子動畫 */
function playHammer(event) {
  const x = event.clientX;
  const y = event.clientY;

  hammer.style.left = `${x - 45}px`;
  hammer.style.top = `${y - 45}px`;

  hammer.classList.remove("swing");

  // 重新觸發 CSS 動畫
  void hammer.offsetWidth;

  hammer.classList.add("swing");

  const frames = [0, 20, 40, 60, 80, 100];

  frames.forEach((position, index) => {
    setTimeout(() => {
      hammer.style.backgroundPosition = `${position}% 50%`;
    }, index * 45);
  });

  setTimeout(() => {
    hammer.classList.remove("swing");
    hammer.style.opacity = "0";
  }, 350);
}

/* 點擊地鼠 */
async function hitMole(hole, event) {
  if (!gameRunning) return;
  if (!hole.classList.contains("is-visible")) return;
  if (hole.classList.contains("is-hit")) return;

  if (hole !== activeHole) return;

  playHammer(event);

  score += POINTS_PER_HIT;
  updateScore();

  const token = ++roundToken;

  clearMoleTimers();

  hole.classList.add("is-hit");
  hole.classList.remove("is-visible");

  setMoleFrame(hole, 6);

  await wait(100);
  if (token !== roundToken) return;

  setMoleFrame(hole, 7);
  await wait(100);
  if (token !== roundToken) return;

  setMoleFrame(hole, 8);
  await wait(180);
  if (token !== roundToken) return;

  hole.classList.add("is-hiding");

  await playRetreatAnimation(hole, token);

  if (gameRunning && token === roundToken) {
    moleTimeout = setTimeout(showMole, 250);
  }
}

/* 開始遊戲 */
function startGame() {
  clearInterval(timerInterval);
  clearMoleTimers();

  roundToken++;

  score = 0;
  timeLeft = GAME_TIME;
  gameRunning = true;

  updateScore();
  updateTime();
  hideAllMoles();
  hideMessage();

  hammer.classList.remove("swing");
  hammer.style.opacity = "0";

  showMole();

  timerInterval = setInterval(() => {
    if (!gameRunning) return;

    timeLeft--;
    updateTime();

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

/* 結束遊戲 */
function endGame() {
  gameRunning = false;

  clearInterval(timerInterval);
  clearMoleTimers();

  roundToken++;
  hideAllMoles();

  hammer.classList.remove("swing");
  hammer.style.opacity = "0";

  showMessage(
    "🎉 遊戲結束！",
    `你得到 ${score} 分！再玩一次，挑戰更高分數吧！`
  );

  messageStartButton.textContent = "再玩一次";
}

/* 按鈕事件 */
startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", startGame);
messageStartButton.addEventListener("click", startGame);
