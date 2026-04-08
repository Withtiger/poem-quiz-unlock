/**
 * 赛博心跳：互动网页主逻辑
 */

const { poem, questions } = window.GAME_DATA;

// 全局状态
const state = {
  currentIndex: 0,
  unlockedCharacters: [],
  isAudioInitiated: false,
  isPoemStarted: false
};

// DOM 元素引用
const elements = {
  introScreen: document.getElementById('intro-screen'),
  quizScreen: document.getElementById('quiz-screen'),
  resultScreen: document.getElementById('result-screen'),
  poemLines: document.getElementById('poem-lines'),
  introAction: document.getElementById('intro-action'),
  startButton: document.getElementById('start-button'),
  
  progressText: document.getElementById('progress-text'),
  progressFill: document.getElementById('progress-fill'),
  questionTitle: document.getElementById('question-title'),
  questionDesc: document.getElementById('question-desc'),
  optionsList: document.getElementById('options-list'),
  
  characterGallery: document.getElementById('character-gallery'),
  restartButton: document.getElementById('restart-button'),
  
  unlockModal: document.getElementById('unlock-modal'),
  unlockAvatar: document.getElementById('unlock-avatar'),
  unlockName: document.getElementById('unlock-name'),
  unlockTitle: document.getElementById('unlock-title'),
  unlockDesc: document.getElementById('unlock-desc'),
  closeModal: document.getElementById('close-modal'),
  
  bgMusic: document.getElementById('bg-music'),
  unlockSound: document.getElementById('unlock-sound')
};

/**
 * 初始化：播放情诗动画
 */
async function initPoem() {
  elements.poemLines.innerHTML = '';
  for (let i = 0; i < poem.length; i++) {
    const line = document.createElement('div');
    line.className = 'poem-line';
    line.textContent = poem[i];
    elements.poemLines.appendChild(line);
    
    // 逐句淡入
    await sleep(1600); // 调整为 1.6 秒
    line.classList.add('visible');
  }
  
  // 显示开始按钮
  await sleep(1200); // 按钮延迟同步缩减
  elements.introAction.classList.remove('hide');
}

/**
 * 切换页面
 */
function switchScreen(targetScreen) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  targetScreen.classList.add('active');
}

/**
 * 渲染题目
 */
function renderQuestion() {
  const question = questions[state.currentIndex];
  
  // 更新进度
  const progressPercent = ((state.currentIndex) / questions.length) * 100;
  elements.progressFill.style.width = `${progressPercent}%`;
  elements.progressText.textContent = `${question.level} / PHASE 0${questions.length}`;
  
  // 更新内容
  elements.questionTitle.textContent = question.title;
  elements.questionTitle.dataset.text = question.title; // 用于可能的故障效果
  elements.questionDesc.textContent = question.description;
  
  // 渲染选项
  elements.optionsList.innerHTML = '';
  question.options.forEach((opt, index) => {
    const card = document.createElement('div');
    card.className = 'option-card';
    card.textContent = opt;
    card.onclick = () => handleOptionClick(index, card);
    elements.optionsList.appendChild(card);
  });
}

/**
 * 处理选项点击
 */
async function handleOptionClick(index, card) {
  // 防止重复点击
  if (elements.optionsList.classList.contains('locked')) return;
  elements.optionsList.classList.add('locked');
  
  card.classList.add('selected');
  
  // 播放解锁音效
  playSound(elements.unlockSound);
  
  // 延迟弹出解锁弹窗
  await sleep(600);
  showUnlockModal(questions[state.currentIndex].character);
}

/**
 * 显示解锁弹窗
 */
function showUnlockModal(character) {
  elements.unlockAvatar.src = character.avatar;
  elements.unlockName.textContent = character.name;
  elements.unlockTitle.textContent = character.title;
  elements.unlockDesc.textContent = character.description;
  
  elements.unlockModal.classList.add('active');
  
  // 记录已解锁
  if (!state.unlockedCharacters.find(c => c.name === character.name)) {
    state.unlockedCharacters.push(character);
  }
}

/**
 * 关闭弹窗并继续
 */
function handleModalClose() {
  // 停止解锁音效，防止重叠
  elements.unlockSound.pause();
  elements.unlockSound.currentTime = 0;

  elements.unlockModal.classList.remove('active');
  elements.optionsList.classList.remove('locked');
  
  if (state.currentIndex < questions.length - 1) {
    state.currentIndex++;
    renderQuestion();
  } else {
    showFinalResult();
  }
}

/**
 * 显示最终结果
 */
function showFinalResult() {
  elements.progressFill.style.width = '100%';
  elements.characterGallery.innerHTML = '';
  
  state.unlockedCharacters.forEach(char => {
    const item = document.createElement('div');
    item.className = 'char-item';
    item.innerHTML = `
      <img src="${char.avatar}" alt="${char.name}">
      <h4>${char.name}</h4>
      <p>${char.title}</p>
    `;
    elements.characterGallery.appendChild(item);
  });
  
  switchScreen(elements.resultScreen);
}

/**
 * 重新开始
 */
function restartGame() {
  state.currentIndex = 0;
  state.unlockedCharacters = [];
  switchScreen(elements.introScreen);
  initPoem();
}

/**
 * 音频控制
 */
function playSound(audioEl) {
  if (!audioEl) return;
  audioEl.currentTime = 0;
  audioEl.play().catch(err => console.warn('Audio play failed:', err));
}

function initAudio() {
  if (state.isAudioInitiated) return;
  state.isAudioInitiated = true;
  elements.bgMusic.volume = 0.5;
  elements.bgMusic.play()
    .then(() => console.log('BG Music playing...'))
    .catch(err => {
      console.warn('Autoplay blocked, waiting for interaction:', err);
      state.isAudioInitiated = false; // 重置，允许后续通过点击触发
    });
}

function stopAudio() {
  elements.bgMusic.pause();
  elements.bgMusic.currentTime = 0; // 重置进度
}

// 工具函数
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 事件监听
elements.startButton.onclick = () => {
  stopAudio(); // 答题时停止播放 opening.mp3
  switchScreen(elements.quizScreen);
  renderQuestion();
};

elements.closeModal.onclick = handleModalClose;
elements.restartButton.onclick = () => {
  restartGame();
  initAudio(); // 重新开始时恢复音乐
};

// 全局点击触发（应对浏览器自动播放限制）
document.addEventListener('click', () => {
  initAudio();
}, { once: false }); // 保持监听，直到成功播放

// 粒子背景特效
function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.top = Math.random() * 100 + '%';
    p.style.width = Math.random() * 3 + 1 + 'px';
    p.style.height = p.style.width;
    p.style.opacity = Math.random() * 0.5;
    p.style.animation = `float ${Math.random() * 10 + 10}s linear infinite`;
    p.style.animationDelay = -Math.random() * 20 + 's';
    container.appendChild(p);
  }
}

// 启动
window.addEventListener('DOMContentLoaded', () => {
  initParticles();
  
  // 提示用户点击开始（为了过浏览器的自动播放限制）
  const tip = document.createElement('div');
  tip.id = 'start-tip';
  tip.innerHTML = '<div class="pulse-icon"></div>点击开启同步';
  tip.style.cssText = 'position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); color:var(--cyber-blue); font-size:1.2rem; letter-spacing:4px; cursor:pointer; z-index:9999; animation: fadeInOut 2s infinite;';
  document.body.appendChild(tip);

  const startInteraction = () => {
    if (state.isPoemStarted) return;
    state.isPoemStarted = true;
    
    // 移除提示
    tip.style.display = 'none';
    
    // 启动音频和诗句
    initAudio();
    initPoem();
    
    // 移除监听
    document.removeEventListener('click', startInteraction);
  };

  document.addEventListener('click', startInteraction);
});
