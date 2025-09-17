const net = new brain.recurrent.LSTM();
let trainingData = [];
let userMoves = [];
let round = 0;

let playerScore = 0;
let aiScore = 0;
let difficulty = "medium";

const choices = ["rock", "paper", "scissor"];

function trainAI(limit = 30) {
  const recentData = trainingData.slice(-limit);

  if (recentData.length > 3) {
    // train in background to prevent UI freeze
    setTimeout(() => {
      try {
        net.train(recentData, { iterations: 50 }); // lighter training
      } catch (e) {
        console.warn("Training error:", e);
      }
    }, 0);
  }
}

function getAIMove() {
  if (difficulty === "easy") {
    return randomChoice();
  }

  if (difficulty === "medium") {
    // Medium = frequency-based AI (fast)
    const last = userMoves[userMoves.length - 1];
    if (!last) return randomChoice();

    const freq = { rock: 0, paper: 0, scissor: 0 };
    for (let i = 0; i < userMoves.length - 1; i++) {
      if (userMoves[i] === last) {
        const next = userMoves[i + 1];
        if (next) freq[next]++;
      }
    }
    const predicted = Object.keys(freq).reduce((a, b) =>
      freq[a] > freq[b] ? a : b
    );
    return counterMove(predicted);
  }

  // Hard mode = trained AI
  if (trainingData.length < 5) return randomChoice();

  try {
    const history = userMoves.slice(-5).join(" ");
    const predicted = net.run(history.trim());
    return counterMove(predicted);
  } catch {
    return randomChoice();
  }
}

function counterMove(move) {
  if (move === "rock") return "paper";
  if (move === "paper") return "scissor";
  if (move === "scissor") return "rock";
  return randomChoice();
}

function randomChoice() {
  return choices[Math.floor(Math.random() * choices.length)];
}

function play(userChoice) {
  round++;
  userMoves.push(userChoice);
  if (userMoves.length > 30) userMoves.shift();

  trainingData.push({ input: userMoves.join(" "), output: userChoice });
  if (trainingData.length > 50) trainingData.shift();

  // only retrain every 3 rounds in hard mode
  if (difficulty === "hard" && round % 3 === 0) {
    trainAI();
  }

  const aiChoice = getAIMove();
  let resultText = "";

  if (userChoice === aiChoice) {
    resultText = "🤝 It's a Draw!";
    playSound(soundDraw);
  } else if (
    (userChoice === "rock" && aiChoice === "scissor") ||
    (userChoice === "paper" && aiChoice === "rock") ||
    (userChoice === "scissor" && aiChoice === "paper")
  ) {
    resultText = "✅ You Win!";
    playerScore++;
    playSound(soundWin);
  } else {
    resultText = "❌ AI Wins!";
    aiScore++;
    playSound(soundLose);
  }

  document.getElementById("result").innerHTML = `
    <p>Round <strong>${round}</strong></p>
    <p>You chose: <strong>${userChoice}</strong></p>
    <p>AI chose: <strong>${aiChoice}</strong></p>
    <h2>${resultText}</h2>
  `;

  document.getElementById("playerScore").textContent = playerScore;
  document.getElementById("aiScore").textContent = aiScore;
  playSound(soundClick);
}

function resetGame() {
  userMoves = [];
  trainingData = [];
  round = 0;
  playerScore = 0;
  aiScore = 0;
  document.getElementById("playerScore").textContent = "0";
  document.getElementById("aiScore").textContent = "0";
  document.getElementById("result").innerHTML = "";
  playSound(soundReset);
}

function changeDifficulty() {
  difficulty = document.getElementById("difficulty").value;
  resetGame();
}

// --- SOUND HANDLING ---
const soundClick = new Audio("sounds/click.mp3");
const soundWin = new Audio("sounds/winner.mp3");
const soundLose = new Audio("sounds/lose.mp3");
const soundDraw = new Audio("sounds/draw.mp3");
const soundReset = new Audio("sounds/reset.mp3");

function playSound(audio) {
  audio.currentTime = 0;
  audio.play().catch(() => {});
}
