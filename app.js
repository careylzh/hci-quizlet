const INTRO_URL = "https://introductiontohci.org/";

const els = {
  loading: document.querySelector("#loading"),
  quiz: document.querySelector("#quiz"),
  results: document.querySelector("#results"),
  tagFilter: document.querySelector("#tag-filter"),
  questionLimit: document.querySelector("#question-limit"),
  restart: document.querySelector("#restart"),
  tryAgain: document.querySelector("#try-again"),
  score: document.querySelector("#score"),
  answered: document.querySelector("#answered"),
  progressBar: document.querySelector("#progress-bar"),
  questionCount: document.querySelector("#question-count"),
  questionTags: document.querySelector("#question-tags"),
  questionText: document.querySelector("#question-text"),
  choices: document.querySelector("#choices"),
  feedback: document.querySelector("#feedback"),
  next: document.querySelector("#next"),
  resultTitle: document.querySelector("#result-title"),
  resultCopy: document.querySelector("#result-copy"),
  introLink: document.querySelector("#intro-link"),
};

let allQuestions = [];
let activeQuestions = [];
let currentIndex = 0;
let correctCount = 0;
let answered = false;

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function formatTag(tag) {
  return tag
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function updateScore() {
  els.score.textContent = String(correctCount);
  els.answered.textContent = String(currentIndex);
  const progress = activeQuestions.length ? (currentIndex / activeQuestions.length) * 100 : 0;
  els.progressBar.style.width = `${progress}%`;
}

function buildTagFilter() {
  const tags = [...new Set(allQuestions.flatMap((question) => question.tags))].sort();
  for (const tag of tags) {
    const option = document.createElement("option");
    option.value = tag;
    option.textContent = formatTag(tag);
    els.tagFilter.append(option);
  }
}

function startQuiz() {
  const tag = els.tagFilter.value;
  const limit = Number(els.questionLimit.value);
  const filtered = tag
    ? allQuestions.filter((question) => question.tags.includes(tag))
    : allQuestions;

  activeQuestions = shuffle(filtered).slice(0, Math.min(limit, filtered.length));
  currentIndex = 0;
  correctCount = 0;
  answered = false;

  els.loading.hidden = true;
  els.results.hidden = true;
  els.quiz.hidden = false;
  updateScore();
  renderQuestion();
}

function renderQuestion() {
  answered = false;
  els.feedback.hidden = true;
  els.feedback.textContent = "";
  els.next.hidden = true;
  els.choices.replaceChildren();

  const question = activeQuestions[currentIndex];
  els.questionCount.textContent = `Question ${currentIndex + 1} of ${activeQuestions.length}`;
  els.questionTags.textContent = question.tags.map(formatTag).join(", ");
  els.questionText.textContent = question.prompt;

  question.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.textContent = `${String.fromCharCode(65 + index)}. ${choice}`;
    button.addEventListener("click", () => chooseAnswer(index));
    els.choices.append(button);
  });
}

function chooseAnswer(choiceIndex) {
  if (answered) return;
  answered = true;

  const question = activeQuestions[currentIndex];
  const isCorrect = choiceIndex === question.answer;
  if (isCorrect) correctCount += 1;
  currentIndex += 1;

  [...els.choices.children].forEach((button, index) => {
    button.disabled = true;
    if (index === question.answer) button.classList.add("correct");
    if (index === choiceIndex && !isCorrect) button.classList.add("incorrect");
  });

  els.feedback.hidden = false;
  els.feedback.replaceChildren();
  const feedbackTitle = document.createElement("strong");
  feedbackTitle.textContent = isCorrect
    ? "Correct."
    : `Not quite. Correct answer: ${String.fromCharCode(65 + question.answer)}.`;
  const explanation = document.createElement("span");
  explanation.textContent = question.explanation;
  els.feedback.append(feedbackTitle, explanation);
  els.next.hidden = false;
  els.next.textContent = currentIndex === activeQuestions.length ? "See results" : "Next";
  updateScore();
}

function showResults() {
  const percent = activeQuestions.length
    ? Math.round((correctCount / activeQuestions.length) * 100)
    : 0;

  els.quiz.hidden = true;
  els.results.hidden = false;
  els.progressBar.style.width = "100%";
  els.resultTitle.textContent = `You scored ${correctCount}/${activeQuestions.length} (${percent}%).`;
  els.resultCopy.textContent =
    percent >= 80
      ? "Strong work. The readings will still reward a deeper pass."
      : "A focused review of the core readings will make these ideas click faster.";
}

function goNext() {
  if (currentIndex >= activeQuestions.length) {
    showResults();
    return;
  }
  renderQuestion();
}

async function loadQuestions() {
  try {
    const response = await fetch("questions.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    allQuestions = await response.json();
    buildTagFilter();
    startQuiz();
  } catch (error) {
    els.loading.textContent =
      "Could not load questions.json. If you opened this file directly, run a local web server or use the GitHub Pages URL.";
    console.error(error);
  }
}

els.next.addEventListener("click", goNext);
els.restart.addEventListener("click", startQuiz);
els.tryAgain.addEventListener("click", startQuiz);
els.tagFilter.addEventListener("change", startQuiz);
els.questionLimit.addEventListener("change", startQuiz);
els.introLink.href = INTRO_URL;

loadQuestions();
