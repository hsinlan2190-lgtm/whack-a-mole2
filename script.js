
const MOLE_SHEET = "assets/sprites/moles/mole_sprite_sheet.png";

const HAMMER_FRAME_POSITIONS = [
  "0%",
  "20%",
  "40%",
  "60%",
  "80%",
  "100%"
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
let nextMoleTimeout = null;
let activeHole = null;
let roundToken = 0;

try {
  bestScore = Number(localStorage.getItem("gardenMoleBest") || 0);
} catch (error) {
  bestScore = 0;
}

bestScoreElement.textContent = bestScore;

/* 建立九個洞 */
function createHoles() {
  holesContainer.innerHTML = "";

  for (let i = 0; i < 9; i++) {
    const hole = document.createElement("button");
    hole.type = "button";
    hole.className = "hole";
    hole.setAttribute("aria-label", `地洞 ${i + 1}`);

    const mole = document.createElement("span");
    mole.className = "mole-sprite";
    mole.style.backgroundImage = `url("${MOLE_SHEET}")`;

    const dirt = document.createElement("span");
    dirt.className = "hole-dirt";

    hole.appendChild(mole);
    hole.appendChild(dirt);

    hole.addEventListener("click", (event) => {
      hitMole(hole, event);
    });

    holesContainer.appendChild(hole);
  }
}

createHoles();

const allHoles = Array.from(document.querySelectorAll(".hole"));

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* 切換地鼠 Sprite Sheet 的格子 */
function setMoleFrame(hole, frameIndex) {
  const mole = hole.querySelector(".mole-sprite");

  // 12 格：每格位置為 0%、9.09%、18.18%……100%
  const position = (frameIndex / 11) * 100;

  mole.style.backgroundPosition = `${position}% 50%`;
}

/* 更新分數 */
function updateScore() {
  scoreElement.textContent = score;

  if (score > bestScore) {
    bestScore = score;
    bestScoreElement.textContent = bestScore;

    try {
      localStorage.setItem("gardenMoleBest", String(bestScore));
    } catch (error) {
      // 不支援儲存時仍可正常遊戲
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

function clearNextMole() {
  if (nextMoleTimeout) {
    clearTimeout(nextMoleTimeout);
    nextMoleTimeout = null;
  }
}

function hideAllMoles() {
  allHoles.forEach(hole => {
    hole.classList.remove("is-visible", "is-hiding", "is-hit");
  });

  activeHole = null;
}

/* 播放地鼠出現：第 1～5 格 */
async function playAppear(hole, token) {
  for (let frame = 0; frame <= 4; frame++) {
    if (!gameRunning || token !== roundToken) return;

    setMoleFrame(hole, frame);
    await wait(90);
  }
}

/* 播放地鼠縮回：第 10～12 格 */
async function playRetreat(hole, token) {
  for (let frame = 9; frame <= 11; frame++) {
    if (token !== roundToken) return;

    setMoleFrame(hole, frame);
    await wait(85);
  }

  if (token !== roundToken) return;

  hole.classList.remove("is-visible", "is-hiding", "is-hit");

  if (activeHole === hole) {
    activeHole = null;
  }
}

/* 隨機挑選一個洞 */
function getRandomHole() {
  const choices = allHoles.filter(hole => hole !== activeHole);
  const pool = choices.length ? choices : allHoles;

  return pool[Math.floor(Math.random() * pool.length)];
}

/* 地鼠出現 */
async function showMole() {
  if (!gameRunning) return;

  clearNextMole();

  const token = ++roundToken;
  const hole = getRandomHole();

  if (activeHole) {
    activeHole.classList.remove("is-visible");
  }

  activeHole = hole;

  hole.classList.remove("is-hit", "is-hiding");
  hole.classList.add("is-visible");

  await playAppear(hole, token);

  if (!gameRunning || token !== roundToken) return;

  // 地鼠停留時間
  const stayTime = 1000 + Math.random() * 500;

  nextMoleTimeout = setTimeout(async () => {
    if (!gameRunning || token !== roundToken) return;

    hole.classList.remove("is-visible");
    hole.classList.add("is-hiding");

    await playRetreat(hole, token);

    if (gameRunning && token === roundToken) {
      nextMoleTimeout = setTimeout(showMole, 250);
    }
  }, stayTime);
}

/* 槌子播放六格動畫 */
function playHammer(event) {
  hammer.style.left = `${event.clientX - 50}px`;
  hammer.style.top = `${event.clientY - 50}px`;

  hammer.classList.remove("swing");
  void hammer.offsetWidth;
  hammer.classList.add("swing");

  HAMMER_FRAME_POSITIONS.forEach((position, index) => {
    setTimeout(() => {
      hammer.style.backgroundPosition = `${position} 50%`;
    }, index * 45);
  });

  setTimeout(() => {
    hammer.classList.remove("swing");
    hammer.style.opacity = "0";
  }, 360);
}

/* 點擊地鼠 */
async function hitMole(hole, event) {
  if (!gameRunning) return;
  if (hole !== activeHole) return;
  if (!hole.classList.contains("is-visible")) return;
  if (hole.classList.contains("is-hit")) return;

  playHammer(event);

  score += POINTS_PER_HIT;
  updateScore();

  const token = ++roundToken;

  clearNextMole();

  hole.classList.remove("is-visible");
  hole.classList.add("is-hit");

  // 第 6～9 格：被打中的表情
  for (let frame = 5; frame <= 8; frame++) {
    if (token !== roundToken) return;

    setMoleFrame(hole, frame);
    await wait(130);
  }

  if (token !== roundToken) return;

  hole.classList.add("is-hiding");

  await playRetreat(hole, token);

  if (gameRunning && token === roundToken) {
    nextMoleTimeout = setTimeout(showMole, 250);
  }
}

/* 開始遊戲 */
function startGame() {
  clearInterval(timerInterval);
  clearNextMole();

  roundToken++;
  hideAllMoles();

  score = 0;
  timeLeft = GAME_TIME;
  gameRunning = true;

  updateScore();
  updateTime();
  hideMessage();

  hammer.classList.remove("swing");
  hammer.style.opacity = "0";
  hammer.style.backgroundPosition = "0% 50%";

  showMole();

  timerInterval = setInterval(() => {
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
  clearNextMole();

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

/* 按鈕 */
startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", startGame);
messageStartButton.addEventListener("click", startGame);
