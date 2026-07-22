/* ============================================
   UI.JS
   Gestiona el menú principal, pausa, game over, el HUD
   y la persistencia del récord mediante LocalStorage.
   ============================================ */

const HIGH_SCORE_KEY = 'fugaDePiedra_highScore';

class UIManager {
  constructor(callbacks) {
    // callbacks: { onStart, onRestart, onResume, onPauseRequest, onGoToMenu }
    this.cb = callbacks;

    this.els = {
      hud: document.getElementById('hud'),
      scoreValue: document.getElementById('scoreValue'),
      coinsValue: document.getElementById('coinsValue'),
      bestValue: document.getElementById('bestValue'),
      powerupIndicators: document.getElementById('powerup-indicators'),
      pauseBtn: document.getElementById('pauseBtn'),

      menuScreen: document.getElementById('menu-screen'),
      startBtn: document.getElementById('startBtn'),
      howtoBtn: document.getElementById('howtoBtn'),
      menuBest: document.getElementById('menuBest'),

      howtoScreen: document.getElementById('howto-screen'),
      backFromHowto: document.getElementById('backFromHowto'),

      pauseScreen: document.getElementById('pause-screen'),
      resumeBtn: document.getElementById('resumeBtn'),
      restartFromPauseBtn: document.getElementById('restartFromPauseBtn'),
      menuFromPauseBtn: document.getElementById('menuFromPauseBtn'),

      gameoverScreen: document.getElementById('gameover-screen'),
      gameoverTitle: document.getElementById('gameoverTitle'),
      finalScore: document.getElementById('finalScore'),
      finalCoins: document.getElementById('finalCoins'),
      finalBest: document.getElementById('finalBest'),
      newRecordTag: document.getElementById('newRecordTag'),
      retryBtn: document.getElementById('retryBtn'),
      menuFromGameoverBtn: document.getElementById('menuFromGameoverBtn'),

      touchControls: document.getElementById('touch-controls')
    };

    this.highScore = parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
    this.els.menuBest.textContent = this.highScore;
    this.els.bestValue.textContent = this.highScore;

    this._bindEvents();
    this._detectTouch();
  }

  _bindEvents() {
    this.els.startBtn.addEventListener('click', () => { audioEngine.playClick(); this.cb.onStart(); });
    this.els.retryBtn.addEventListener('click', () => { audioEngine.playClick(); this.cb.onRestart(); });
    this.els.resumeBtn.addEventListener('click', () => { audioEngine.playClick(); this.cb.onResume(); });
    this.els.restartFromPauseBtn.addEventListener('click', () => { audioEngine.playClick(); this.cb.onRestart(); });
    this.els.pauseBtn.addEventListener('click', () => { audioEngine.playClick(); this.cb.onPauseRequest(); });
    this.els.menuFromPauseBtn.addEventListener('click', () => { audioEngine.playClick(); this.cb.onGoToMenu(); });
    this.els.menuFromGameoverBtn.addEventListener('click', () => { audioEngine.playClick(); this.cb.onGoToMenu(); });

    this.els.howtoBtn.addEventListener('click', () => {
      audioEngine.playClick();
      this.els.menuScreen.classList.add('hidden');
      this.els.howtoScreen.classList.remove('hidden');
    });
    this.els.backFromHowto.addEventListener('click', () => {
      audioEngine.playClick();
      this.els.howtoScreen.classList.add('hidden');
      this.els.menuScreen.classList.remove('hidden');
    });
  }

  _detectTouch() {
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    if (isTouch) this.els.touchControls.classList.remove('hidden');
  }

  showMenu() {
    this._hideAllScreens();
    this.els.menuScreen.classList.remove('hidden');
    this.els.hud.classList.add('hidden');
    this.els.menuBest.textContent = this.highScore;
  }

  showGame() {
    this._hideAllScreens();
    this.els.hud.classList.remove('hidden');
  }

  showPause() {
    this.els.pauseScreen.classList.remove('hidden');
  }

  hidePause() {
    this.els.pauseScreen.classList.add('hidden');
  }

  showGameOver(score, coins, causeOfDeath) {
    this.els.hud.classList.add('hidden');
    const isNewRecord = score > this.highScore;
    if (isNewRecord) {
      this.highScore = score;
      localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
    }
    this.els.gameoverTitle.textContent = causeOfDeath === 'fall' ? '¡Caíste al vacío!' : '¡El Coloso te atrapó!';
    this.els.finalScore.textContent = Math.floor(score);
    this.els.finalCoins.textContent = coins;
    this.els.finalBest.textContent = this.highScore;
    this.els.newRecordTag.classList.toggle('hidden', !isNewRecord);
    this.els.gameoverScreen.classList.remove('hidden');
  }

  _hideAllScreens() {
    this.els.menuScreen.classList.add('hidden');
    this.els.howtoScreen.classList.add('hidden');
    this.els.pauseScreen.classList.add('hidden');
    this.els.gameoverScreen.classList.add('hidden');
  }

  updateHUD(score, coins) {
    this.els.scoreValue.textContent = Math.floor(score);
    this.els.coinsValue.textContent = coins;
    this.els.bestValue.textContent = this.highScore;
  }

  updatePowerupIndicators(player) {
    const chips = [];
    if (player.shield) chips.push({ label: '🛡 Escudo' });
    if (player.magnetTimer > 0) chips.push({ label: `🧲 ${player.magnetTimer.toFixed(0)}s` });
    if (player.speedBoostTimer > 0) chips.push({ label: `⚡ ${player.speedBoostTimer.toFixed(0)}s` });
    if (player.jumpBoostTimer > 0) chips.push({ label: `⬆ ${player.jumpBoostTimer.toFixed(0)}s` });

    this.els.powerupIndicators.innerHTML = chips
      .map(c => `<div class="powerup-chip">${c.label}</div>`)
      .join('');
  }
}
