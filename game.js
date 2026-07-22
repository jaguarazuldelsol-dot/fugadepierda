/* ============================================
   GAME.JS
   Motor principal: bucle de juego, cámara, fondo parallax,
   ciclo día/noche, la criatura perseguidora (Coloso de Piedra),
   sistema de partículas, entrada de teclado/táctil, colisiones,
   dificultad progresiva y máquina de estados del juego.
   ============================================ */

/* ---------- Configuración global ---------- */
const CONFIG = {
  CANVAS_W: 960,
  CANVAS_H: 540,
  GROUND_Y: 420,
  BASE_SPEED: 320,
  MAX_SPEED: 760,
  SPEED_RAMP: 3.2,          // px/s^2 de incremento de velocidad
  DIFFICULTY_RAMP: 0.045,   // incremento del nivel de dificultad por segundo
  SCORE_PER_SECOND: 10,
  COIN_SCORE: 25
};

/* ---------- Estados del juego ---------- */
const STATE = { MENU: 'menu', PLAYING: 'playing', PAUSED: 'paused', GAMEOVER: 'gameover' };

class ParticleSystem {
  constructor() { this.particles = []; }

  burst(x, y, color, count = 12, speed = 220, life = 0.5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * s,
        vy: Math.sin(angle) * s - 80,
        life, maxLife: life,
        color,
        size: 2 + Math.random() * 3
      });
    }
  }

  dust(x, y) {
    this.particles.push({
      x, y, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 20,
      life: 0.4, maxLife: 0.4, color: 'rgba(200,190,170,0.6)', size: 3 + Math.random() * 3
    });
  }

  update(dt) {
    this.particles.forEach(p => {
      p.life -= dt;
      p.vy += 500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    });
    this.particles = this.particles.filter(p => p.life > 0);
  }

  draw(ctx) {
    this.particles.forEach(p => {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
}

/* ---------- El Coloso de Piedra: criatura perseguidora original ---------- */
class Colossus {
  constructor(groundY) {
    this.groundY = groundY;
    this.bob = 0;
    this.roarTimer = 6 + Math.random() * 4;
    this.lungeTimer = 0;
    this.lungeOffset = 0;
  }

  update(dt, intensity) {
    this.bob += dt * 2.2;
    this.roarTimer -= dt;
    if (this.roarTimer <= 0) {
      audioEngine.playRoar();
      this.roarTimer = 7 + Math.random() * 5 - intensity * 0.3;
      this.lungeTimer = 0.6;
    }
    if (this.lungeTimer > 0) {
      this.lungeTimer -= dt;
      this.lungeOffset = Math.sin((0.6 - this.lungeTimer) / 0.6 * Math.PI) * 40;
    } else {
      this.lungeOffset = 0;
    }
  }

  /* Se dibuja fijo respecto a la cámara, detrás del jugador, con un ligero
     balanceo para transmitir su enorme peso y amenaza constante. */
  draw(ctx, w, h) {
    ctx.save();
    const baseX = -40 + this.lungeOffset;
    const bobY = Math.sin(this.bob) * 6;
    ctx.translate(baseX, 0);

    // Sombra proyectada
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(90, this.groundY + 10, 110, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Piernas
    ctx.fillStyle = '#4a4d55';
    roundRect(ctx, 30, this.groundY - 130 + bobY, 34, 130, 8); ctx.fill();
    roundRect(ctx, 110, this.groundY - 130 - bobY, 34, 130, 8); ctx.fill();

    // Torso rocoso
    ctx.fillStyle = '#5c5f68';
    ctx.beginPath();
    ctx.moveTo(10, this.groundY - 120 + bobY * 0.5);
    ctx.lineTo(30, this.groundY - 260 + bobY);
    ctx.lineTo(90, this.groundY - 300 + bobY);
    ctx.lineTo(160, this.groundY - 250 + bobY);
    ctx.lineTo(170, this.groundY - 110 + bobY * 0.5);
    ctx.closePath();
    ctx.fill();

    // Grietas luminosas (núcleo de energía)
    ctx.strokeStyle = 'rgba(255,140,60,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(70, this.groundY - 180 + bobY);
    ctx.lineTo(95, this.groundY - 210 + bobY);
    ctx.lineTo(85, this.groundY - 240 + bobY);
    ctx.stroke();

    // Brazos enormes
    ctx.fillStyle = '#54575f';
    ctx.beginPath();
    ctx.ellipse(15, this.groundY - 200 + bobY, 22, 55, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(175, this.groundY - 190 - bobY, 24, 60, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Cabeza con ojos brillantes
    ctx.fillStyle = '#63666f';
    ctx.beginPath();
    ctx.ellipse(95, this.groundY - 300 + bobY, 42, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8c3c';
    ctx.beginPath(); ctx.arc(80, this.groundY - 300 + bobY, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(110, this.groundY - 300 + bobY, 6, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }
}

/* ---------- Fondo con parallax + ciclo día/noche ---------- */
class Background {
  constructor(w, h, groundY) {
    this.w = w; this.h = h; this.groundY = groundY;
    this.cycleTime = 0;
    this.cycleDuration = 75; // segundos por ciclo completo día-noche

    // Capas de montañas / dunas a distintas profundidades
    this.layers = [
      { speedMul: 0.08, color1: '#1c2438', color2: '#141a2b', points: this._genPoints(6, 90), offset: 0 },
      { speedMul: 0.18, color1: '#232e4a', color2: '#1a2338', points: this._genPoints(8, 60), offset: 0 },
      { speedMul: 0.35, color1: '#2c3a5c', color2: '#20293f', points: this._genPoints(10, 40), offset: 0 }
    ];

    this.stars = Array.from({ length: 60 }, () => ({
      x: Math.random() * w, y: Math.random() * h * 0.55, r: Math.random() * 1.6 + 0.4, tw: Math.random() * Math.PI * 2
    }));
  }

  _genPoints(count, amp) {
    const pts = [];
    for (let i = 0; i <= count; i++) pts.push(Math.random() * amp);
    return pts;
  }

  update(dt, speed) {
    this.cycleTime = (this.cycleTime + dt) % this.cycleDuration;
    this.layers.forEach(l => { l.offset = (l.offset + speed * l.speedMul * dt) % this.w; });
  }

  /* Devuelve 0 = mediodía, 1 = medianoche, interpolado suavemente */
  get nightAmount() {
    const t = this.cycleTime / this.cycleDuration; // 0..1
    return (Math.cos(t * Math.PI * 2) * -0.5 + 0.5); // oscila suave
  }

  draw(ctx) {
    const night = this.nightAmount;

    // Cielo degradado que se mezcla entre paleta diurna y nocturna
    const dayTop = [120, 170, 220], dayBot = [255, 200, 150];
    const nightTop = [10, 14, 30], nightBot = [40, 30, 60];
    const topColor = lerpColor(dayTop, nightTop, night);
    const botColor = lerpColor(dayBot, nightBot, night);

    const grad = ctx.createLinearGradient(0, 0, 0, this.h * 0.75);
    grad.addColorStop(0, `rgb(${topColor.join(',')})`);
    grad.addColorStop(1, `rgb(${botColor.join(',')})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);

    // Estrellas (visibles de noche)
    if (night > 0.35) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (night - 0.35) / 0.4);
      this.stars.forEach(s => {
        const tw = 0.6 + Math.sin(s.tw + this.cycleTime * 2) * 0.4;
        ctx.globalAlpha = Math.min(1, (night - 0.35) / 0.4) * tw;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }

    // Sol / Luna recorriendo un arco
    const t = this.cycleTime / this.cycleDuration;
    const arcX = this.w * t;
    const arcY = this.h * 0.42 - Math.sin(t * Math.PI) * this.h * 0.32;
    ctx.save();
    ctx.fillStyle = night > 0.5 ? '#e8e8f0' : '#fff3c4';
    ctx.shadowColor = night > 0.5 ? 'rgba(230,230,255,0.6)' : 'rgba(255,220,140,0.7)';
    ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.arc(arcX, Math.max(30, arcY), 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Capas de montañas parallax
    this.layers.forEach(layer => {
      ctx.fillStyle = lerpColor(hexToRgbArr(layer.color1), [10, 12, 22], night * 0.6);
      this._drawLayer(ctx, layer, 0);
      this._drawLayer(ctx, layer, this.w);
    });
  }

  _drawLayer(ctx, layer, extraOffset) {
    const pts = layer.points;
    const segW = this.w / (pts.length - 1);
    ctx.beginPath();
    ctx.moveTo(-layer.offset + extraOffset, this.groundY);
    for (let i = 0; i < pts.length; i++) {
      ctx.lineTo(-layer.offset + extraOffset + i * segW, this.groundY - 60 - pts[i] * 1.6);
    }
    ctx.lineTo(-layer.offset + extraOffset + this.w, this.groundY);
    ctx.closePath();
    ctx.fill();
  }
}

function lerpColor(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}
function hexToRgbArr(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.substring(0, 2), 16), parseInt(h.substring(2, 4), 16), parseInt(h.substring(4, 6), 16)];
}

/* AABB simple para detección de colisiones */
function aabbIntersect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/* ============================================
   MOTOR PRINCIPAL DEL JUEGO
   ============================================ */
class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this._resize();
    window.addEventListener('resize', () => this._resize());

    this.state = STATE.MENU;
    this.player = new Player(CONFIG.GROUND_Y);
    this.background = new Background(CONFIG.CANVAS_W, CONFIG.CANVAS_H, CONFIG.GROUND_Y);
    this.colossus = new Colossus(CONFIG.GROUND_Y);
    this.obstacleManager = new ObstacleManager(CONFIG.GROUND_Y, CONFIG.CANVAS_W);
    this.powerupManager = new PowerUpManager(CONFIG.GROUND_Y, CONFIG.CANVAS_W);
    this.particles = new ParticleSystem();

    this.ui = new UIManager({
      onStart: () => this.startGame(),
      onRestart: () => this.startGame(),
      onResume: () => this.resumeGame(),
      onPauseRequest: () => this.togglePause(),
      onGoToMenu: () => this.goToMenu()
    });

    this.score = 0;
    this.coins = 0;
    this.speed = CONFIG.BASE_SPEED;
    this.difficulty = 0;
    this.time = 0;
    this.lastTimestamp = null;

    this._bindInput();
    requestAnimationFrame(ts => this._loop(ts));
  }

  _resize() {
    // Mantiene la resolución lógica fija y escala visualmente vía CSS
    this.canvas.width = CONFIG.CANVAS_W;
    this.canvas.height = CONFIG.CANVAS_H;
    const scale = Math.min(window.innerWidth / CONFIG.CANVAS_W, window.innerHeight / CONFIG.CANVAS_H);
    this.canvas.style.width = `${CONFIG.CANVAS_W * scale}px`;
    this.canvas.style.height = `${CONFIG.CANVAS_H * scale}px`;
  }

  /* ---------- Entrada: teclado y controles táctiles ---------- */
  _bindInput() {
    const handleJumpInput = () => {
      audioEngine.init(); audioEngine.resume();
      if (this.state === STATE.PLAYING) {
        if (this.player.jump()) {
          audioEngine[this.player.jumpsUsed > 1 ? 'playDoubleJump' : 'playJump']();
          this.particles.dust(this.player.x + this.player.width / 2, CONFIG.GROUND_Y);
        }
      } else if (this.state === STATE.MENU) {
        this.startGame();
      }
    };
    const handleSlideStart = () => {
      if (this.state === STATE.PLAYING) {
        const wasSliding = this.player.sliding;
        this.player.startSlide();
        if (!wasSliding && this.player.sliding) audioEngine.playSlide();
      }
    };
    const handleSlideEnd = () => {
      if (this.state === STATE.PLAYING) this.player.endSlide();
    };

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'Space', 'KeyW', 'KeyS'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') handleJumpInput();
      if (e.code === 'ArrowDown' || e.code === 'KeyS') handleSlideStart();
      if (e.code === 'Escape') { if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) this.togglePause(); }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') handleSlideEnd();
    });

    // Controles táctiles dedicados
    const jumpBtn = document.getElementById('touchJump');
    const slideBtn = document.getElementById('touchSlide');
    jumpBtn.addEventListener('touchstart', (e) => { e.preventDefault(); handleJumpInput(); }, { passive: false });
    jumpBtn.addEventListener('mousedown', handleJumpInput);
    slideBtn.addEventListener('touchstart', (e) => { e.preventDefault(); handleSlideStart(); }, { passive: false });
    slideBtn.addEventListener('touchend', (e) => { e.preventDefault(); handleSlideEnd(); }, { passive: false });
    slideBtn.addEventListener('mousedown', handleSlideStart);
    slideBtn.addEventListener('mouseup', handleSlideEnd);

    // Deslizamiento (swipe) en cualquier parte del lienzo, como alternativa móvil
    let touchStartY = null, touchStartX = null, touchStartTime = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      touchStartY = t.clientY; touchStartX = t.clientX; touchStartTime = performance.now();
    }, { passive: true });
    this.canvas.addEventListener('touchend', (e) => {
      if (touchStartY === null) return;
      const t = e.changedTouches[0];
      const dy = t.clientY - touchStartY;
      const dx = t.clientX - touchStartX;
      const dt = performance.now() - touchStartTime;
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) && dt < 500) {
        if (dy < 0) handleJumpInput(); else { handleSlideStart(); setTimeout(handleSlideEnd, 500); }
      } else if (dt < 250 && Math.abs(dx) < 30 && Math.abs(dy) < 30) {
        handleJumpInput();
      }
      touchStartY = null;
    }, { passive: true });
  }

  /* ---------- Gestión de estados ---------- */
  startGame() {
    audioEngine.init(); audioEngine.resume(); audioEngine.startMusic();
    this.player.reset();
    this.obstacleManager.reset();
    this.powerupManager.reset();
    this.particles.particles = [];
    this.score = 0;
    this.coins = 0;
    this.speed = CONFIG.BASE_SPEED;
    this.difficulty = 0;
    this.time = 0;
    this.state = STATE.PLAYING;
    this.ui.showGame();
  }

  togglePause() {
    if (this.state === STATE.PLAYING) {
      this.state = STATE.PAUSED;
      this.ui.showPause();
      audioEngine.stopMusic();
    } else if (this.state === STATE.PAUSED) {
      this.resumeGame();
    }
  }

  resumeGame() {
    this.state = STATE.PLAYING;
    this.ui.hidePause();
    audioEngine.startMusic();
  }

  goToMenu() {
    this.state = STATE.MENU;
    audioEngine.stopMusic();
    this.ui.showMenu();
  }

  triggerGameOver(cause) {
    if (this.state === STATE.GAMEOVER) return;
    this.state = STATE.GAMEOVER;
    audioEngine.stopMusic();
    audioEngine.playGameOver();
    this.ui.showGameOver(this.score, this.coins, cause);
  }

  /* ---------- Bucle principal ---------- */
  _loop(timestamp) {
    if (this.lastTimestamp === null) this.lastTimestamp = timestamp;
    let dt = (timestamp - this.lastTimestamp) / 1000;
    dt = Math.min(dt, 0.033); // clamp para evitar saltos grandes (pestaña en segundo plano)
    this.lastTimestamp = timestamp;

    this._update(dt);
    this._draw();

    requestAnimationFrame(ts => this._loop(ts));
  }

  _update(dt) {
    // El fondo y el coloso siguen animándose incluso en el menú para dar vida a la pantalla
    this.background.update(dt, this.state === STATE.PLAYING ? this.speed : 60);
    this.colossus.update(dt, this.difficulty);

    if (this.state !== STATE.PLAYING) return;

    this.time += dt;
    this.difficulty += CONFIG.DIFFICULTY_RAMP * dt;
    this.speed = Math.min(CONFIG.MAX_SPEED, CONFIG.BASE_SPEED + this.time * CONFIG.SPEED_RAMP);
    const effectiveSpeed = this.player.speedBoostTimer > 0 ? this.speed * 1.5 : this.speed;

    this.score += CONFIG.SCORE_PER_SECOND * dt * (this.player.speedBoostTimer > 0 ? 1.5 : 1);

    // Física del jugador: primero determinar soporte (plataforma / hueco)
    const platform = this.obstacleManager.platformAt(this.player.x + this.player.width / 2);
    const inGap = !platform && this.obstacleManager.isGapAt(this.player.x + this.player.width / 2);
    this.player.update(dt, inGap, platform);

    // Rastro de polvo mientras corre
    if (this.player.grounded && !this.player.sliding && Math.random() < 0.25) {
      this.particles.dust(this.player.x + 6, CONFIG.GROUND_Y);
    }

    // Caída en un hueco -> game over por caída
    if (this.player.y > CONFIG.CANVAS_H + 40) {
      audioEngine.playFall();
      this.triggerGameOver('fall');
      return;
    }

    // Actualizar obstáculos, plataformas, huecos y power-ups
    this.obstacleManager.update(dt, effectiveSpeed, this.difficulty, this.time);
    const magnetTarget = this.player.magnetTimer > 0
      ? { x: this.player.x + this.player.width / 2, y: this.player.y + this.player.height / 2 }
      : null;
    this.obstacleManager.updateCoins(dt, effectiveSpeed, magnetTarget);
    this.powerupManager.update(dt, effectiveSpeed);
    this.particles.update(dt);

    this._checkCollisions();
    this.ui.updateHUD(this.score, this.coins);
    this.ui.updatePowerupIndicators(this.player);
  }

  _checkCollisions() {
    const pBounds = this.player.getBounds();

    // Obstáculos sólidos
    for (const o of this.obstacleManager.obstacles) {
      if (aabbIntersect(pBounds, o.getBounds())) {
        const result = this.player.takeHit();
        if (result === 'shield') {
          audioEngine.playShieldBreak();
          this.particles.burst(o.x + o.w / 2, o.y + o.h / 2, 'rgba(120,220,255,0.9)', 16);
        } else {
          audioEngine.playHit();
          this.particles.burst(o.x + o.w / 2, o.y + o.h / 2, 'rgba(255,90,60,0.9)', 20);
          this.triggerGameOver('caught');
          return;
        }
        o.markedForRemoval = true;
      }
    }

    // Monedas
    for (const c of this.obstacleManager.coins) {
      if (!c.collected && aabbIntersect(pBounds, c.getBounds())) {
        c.collected = true;
        this.coins++;
        this.score += CONFIG.COIN_SCORE;
        audioEngine.playCoin();
        this.particles.burst(c.x, c.y, 'rgba(255,210,77,0.9)', 8, 140, 0.35);
      }
    }

    // Power-ups
    for (const p of this.powerupManager.items) {
      if (!p.collected && aabbIntersect(pBounds, p.getBounds())) {
        p.collected = true;
        audioEngine.playPowerup();
        this.particles.burst(p.x, p.y, hexToRgba(POWERUP_DEFS[p.type].color, 0.9), 14);
        this._applyPowerup(p.type);
      }
    }
  }

  _applyPowerup(type) {
    switch (type) {
      case 'shield': this.player.shield = true; break;
      case 'magnet': this.player.magnetTimer = POWERUP_DEFS.magnet.duration; break;
      case 'speed': this.player.speedBoostTimer = POWERUP_DEFS.speed.duration; break;
      case 'jump': this.player.jumpBoostTimer = POWERUP_DEFS.jump.duration; break;
    }
  }

  /* ---------- Dibujo ---------- */
  _draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);

    this.background.draw(ctx);

    // El Coloso se dibuja en una capa media, siempre amenazando desde atrás
    this.colossus.draw(ctx, CONFIG.CANVAS_W, CONFIG.CANVAS_H);

    // Suelo
    ctx.fillStyle = '#3a3f52';
    ctx.fillRect(0, CONFIG.GROUND_Y, CONFIG.CANVAS_W, CONFIG.CANVAS_H - CONFIG.GROUND_Y);
    ctx.fillStyle = '#4b5170';
    ctx.fillRect(0, CONFIG.GROUND_Y, CONFIG.CANVAS_W, 6);

    this.obstacleManager.draw(ctx);
    this.powerupManager.draw(ctx);
    this.particles.draw(ctx);

    if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) {
      this.player.draw(ctx);
    }

    // Viñeta suave para dar profundidad cinematográfica
    const vg = ctx.createRadialGradient(
      CONFIG.CANVAS_W / 2, CONFIG.CANVAS_H / 2, CONFIG.CANVAS_H * 0.35,
      CONFIG.CANVAS_W / 2, CONFIG.CANVAS_H / 2, CONFIG.CANVAS_H * 0.85
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.gameInstance = new Game();
});
