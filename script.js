
/* =====================================
   Garden Whack-a-Mole
   12 張地鼠 PNG + 6 張木槌 PNG
===================================== */

/* 圖片路徑 */

const MOLE_PATH = "assets/sprites/moles/";
const HAMMER_PATH = "assets/sprites/hammer/";

/* 地鼠 12 張圖片 */

const moleFrames = [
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

/* 木槌 6 張圖片 */

const hammerFrames = [
  "hammer_01.png",
  "hammer_02.png",
  "hammer_03.png",
  "hammer_04.png",
  "hammer_05.png",
  "hammer_06.png"
];

/* 遊戲設定 */

const GAME_TIME = 30;
const POINTS = 10;

/* HTML 元素 */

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

const hammerContainer = document.getElementById("hammer-container");
const hammerImage = document.getElementById("hammer-image");

/* 遊戲變數 */

let score = 0;
let timeLeft = GAME_TIME;
let bestScore = 0;

let gameRunning = false;

let timerInterval = null;
let moleTimeout = null;

let activeHole = null;
let roundToken = 0;
let hammerToken = 0;

/* 讀取最高分 */

try {
  bestScore = Number(
    localStorage.getItem("gardenMoleBest") || 0
  );
} catch (error) {
  bestScore = 0;
}

bestScoreElement.textContent = bestScore;


/* =====================================
   預載入圖片
===================================== */

const preloadedImages = [];

function preloadImages() {
  const allFiles = [
    ...moleFrames.map(file => MOLE_PATH + file),
    ...hammerFrames.map(file => HAMMER_PATH + file)
  ];

  allFiles.forEach(src => {
    const image = new Image();
    image.src = src;
    preloadedImages.push(image);
  });
}

preloadImages();


/* =====================================
   建立九個地洞
===================================== */

function createHoles() {
  holesContainer.innerHTML = "";

  for (let i = 0; i < 9; i++) {

    const hole = document.createElement("button");

    hole.type = "button";
    hole.className = "hole";
    hole.setAttribute("aria-label", `地洞 ${i + 1}`);

    /* 地鼠圖片容器 */

    const moleWindow = document.createElement("span");
    moleWindow.className = "mole-window";

    const moleImage = document.createElement("img");

    moleImage.className = "mole-image";
    moleImage.alt = "";
    moleImage.draggable = false;

    /* 洞口泥土 */

    const dirt = document.createElement("span");
    dirt.className = "hole-dirt";

    moleWindow.appendChild(moleImage);

    hole.appendChild(moleWindow);
    hole.appendChild(dirt);

    /* 點擊事件 */

    hole.addEventListener("click", event => {
      hitMole(hole, event);
    });

    holesContainer.appendChild(hole);
  }
}

createHoles();

const allHoles = Array.from(
  document.querySelectorAll(".hole")
);


/* =====================================
   基本功能
===================================== */

function wait(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

function updateScore() {
  scoreElement.textContent = score;

  if (score > bestScore) {
    bestScore = score;

    bestScoreElement.textContent = bestScore;

    try {
      localStorage.setItem(
        "gardenMoleBest",
        String(bestScore)
      );
    } catch (error) {
      // 無法儲存最高分時，遊戲仍然可以繼續
    }
  }
}

function updateTime() {
  timeElement.textContent = timeLeft;
}

function showMessage(title, message) {
  messageTitle.textContent = title;
  messageText.textContent = message;

  gameMessage.classList.remove("hidden");
}

function hideMessage() {
  gameMessage.classList.add("hidden");
}

function clearMoleTimeout() {
  if (moleTimeout !== null) {
    clearTimeout(moleTimeout);
    moleTimeout = null;
  }
}


/* =====================================
   顯示指定地鼠圖片
===================================== */

function setMoleFrame(hole, frameNumber) {

  const image = hole.querySelector(".mole-image");

  const file = moleFrames[frameNumber - 1];

  image.src = MOLE_PATH + file;
}


/* =====================================
   地鼠出現動畫
   01 → 02 → 03 → 04 → 05
===================================== */

async function playMoleAppear(hole, token) {

  for (let frame = 1; frame <= 5; frame++) {

    if (!gameRunning || token !== roundToken) {
      return;
    }

    setMoleFrame(hole, frame);

    await wait(90);
  }
}


/* =====================================
   地鼠被打中動畫
   06 → 07 → 08 → 09
===================================== */

async function playMoleHit(hole, token) {

  for (let frame = 6; frame <= 9; frame++) {

    if (token !== roundToken) {
      return;
    }

    setMoleFrame(hole, frame);

    await wait(130);
  }
}


/* =====================================
   地鼠縮回動畫
   10 → 11 → 12
===================================== */

async function playMoleRetreat(hole, token) {

  for (let frame = 10; frame <= 12; frame++) {

    if (token !== roundToken) {
      return;
    }

    setMoleFrame(hole, frame);

    await wait(90);
  }

  if (token !== roundToken) {
    return;
  }

  hole.classList.remove(
    "is-visible",
    "is-hit"
  );

  if (activeHole === hole) {
    activeHole = null;
  }
}


/* =====================================
   隨機選擇地洞
===================================== */

function getRandomHole() {

  const available = allHoles.filter(
    hole => hole !== activeHole
  );

  const choices = available.length
    ? available
    : allHoles;

  return choices[
    Math.floor(Math.random() * choices.length)
  ];
}


/* =====================================
   地鼠出現
===================================== */

async function showMole() {

  if (!gameRunning) {
    return;
  }

  clearMoleTimeout();

  const token = ++roundToken;

  const hole = getRandomHole();

  activeHole = hole;

  hole.classList.remove("is-hit");

  hole.classList.add("is-visible");

  /* 播放 1～5 格 */

  await playMoleAppear(hole, token);

  if (!gameRunning || token !== roundToken) {
    return;
  }

  /* 地鼠停留時間 */

  const stayTime = 1000 + Math.random() * 500;

  moleTimeout = setTimeout(async () => {

    if (!gameRunning || token !== roundToken) {
      return;
    }

    /* 沒有打中，直接縮回 */

    await playMoleRetreat(hole, token);

    if (gameRunning && token === roundToken) {

      moleTimeout = setTimeout(
        showMole,
        300
      );
    }

  }, stayTime);
}


/* =====================================
   木槌動畫
   01 → 02 → 03 → 04 → 05 → 06
===================================== */

async function playHammer(event) {

  const token = ++hammerToken;

  hammerContainer.style.left =
    `${event.clientX - 55}px`;

  hammerContainer.style.top =
    `${event.clientY - 55}px`;

  hammerContainer.classList.add("active");

  for (let i = 0; i < hammerFrames.length; i++) {

    if (token !== hammerToken) {
      return;
    }

    hammerImage.src =
      HAMMER_PATH + hammerFrames[i];

    await wait(65);
  }

  if (token !== hammerToken) {
    return;
  }

  hammerContainer.classList.remove("active");
}


/* =====================================
   打中地鼠
===================================== */

async function hitMole(hole, event) {

  if (!gameRunning) {
    return;
  }

  if (hole !== activeHole) {
    return;
  }

  if (!hole.classList.contains("is-visible")) {
    return;
  }

  if (hole.classList.contains("is-hit")) {
    return;
  }

  /* 播放木槌 */

  playHammer(event);

  /* 加分 */

  score += POINTS;

  updateScore();

  /* 取消地鼠原本的計時 */

  clearMoleTimeout();

  /* 產生新的動畫識別碼 */

  const token = ++roundToken;

  /* 標記為已擊中 */

  hole.classList.remove("is-visible");
  hole.classList.add("is-hit");

  /* 播放 6～9 格 */

  await playMoleHit(hole, token);

  if (token !== roundToken || !gameRunning) {
    return;
  }

  /* 播放 10～12 格縮回 */

  await playMoleRetreat(hole, token);

  if (token !== roundToken || !gameRunning) {
    return;
  }

  /* 下一隻地鼠出現 */

  moleTimeout = setTimeout(
    showMole,
    300
  );
}


/* =====================================
   隱藏所有地鼠
===================================== */

function hideAllMoles() {

  allHoles.forEach(hole => {

    hole.classList.remove(
      "is-visible",
      "is-hit"
    );

    const image = hole.querySelector(".mole-image");

    image.removeAttribute("src");
  });

  activeHole = null;
}


/* =====================================
   開始遊戲
===================================== */

function startGame() {

  clearInterval(timerInterval);

  clearMoleTimeout();

  roundToken++;
  hammerToken++;

  hideAllMoles();

  hammerContainer.classList.remove("active");

  score = 0;
  timeLeft = GAME_TIME;

  gameRunning = true;

  updateScore();
  updateTime();

  hideMessage();

  /* 第一隻地鼠出現 */

  showMole();

  /* 倒數計時 */

  timerInterval = setInterval(() => {

    timeLeft--;

    updateTime();

    if (timeLeft <= 0) {
      endGame();
    }

  }, 1000);
}


/* =====================================
   結束遊戲
===================================== */

function endGame() {

  gameRunning = false;

  clearInterval(timerInterval);

  clearMoleTimeout();

  roundToken++;
  hammerToken++;

  hideAllMoles();

  hammerContainer.classList.remove("active");

  showMessage(
    "🎉 遊戲結束！",
    `你總共得到 ${score} 分！再挑戰一次吧！`
  );

  messageStartButton.textContent = "再玩一次";
}


/* =====================================
   按鈕事件
===================================== */

startButton.addEventListener(
  "click",
  startGame
);

resetButton.addEventListener(
  "click",
  startGame
);

messageStartButton.addEventListener(
  "click",
  startGame
);
