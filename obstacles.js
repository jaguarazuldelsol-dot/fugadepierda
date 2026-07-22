/* ============================================
   OBSTACLES.JS
   Define todos los obstáculos originales del juego, las monedas,
   los huecos en el suelo y las plataformas móviles, además del
   gestor (ObstacleManager) que los genera y recicla.
   ============================================ */

const OBSTACLE_TYPES = ['barrel', 'rock', 'log', 'spike', 'hangingTrap'];

class Obstacle {
  constructor(type, x, groundY) {
    this.type = type;
    this.x = x;
    this.markedForRemoval = false;

    switch (type) {
      case 'barrel':
        this.w = 42; this.h = 42;
        this.y = groundY - this.h;
        this.color = '#8a5a2b';
        break;
      case 'rock':
        this.w = 54; this.h = 46;
        this.y = groundY - this.h;
        this.color = '#6b6f76';
        break;
      case 'log':
        this.w = 90; this.h = 34;
        this.y = groundY - this.h;
        this.color = '#5a3d24';
        break;
      case 'spike':
        this.w = 46; this.h = 34;
        this.y = groundY - this.h;
        this.color = '#7c7c7c';
        break;
      case 'hangingTrap':
        // Trampa colgante: obliga a deslizarse
        this.w = 60; this.h = 30;
        this.y = groundY - 96;
        this.color = '#4a3527';
        break;
    }
    this.rotation = 0;
    this.bob = Math.random() * Math.PI * 2;
  }

  update(dt, speed) {
    this.x -= speed * dt;
    if (this.type === 'barrel') this.rotation -= speed * dt * 0.05;
    if (this.type === 'hangingTrap') this.bob += dt * 3;
    if (this.x + this.w < -50) this.markedForRemoval = true;
  }

  getBounds() {
    const pad = this.type === 'rock' ? 4 : 3;
    return { x: this.x + pad, y: this.y + pad, w: this.w - pad * 2, h: this.h - pad * 2 };
  }

  draw(ctx) {
    ctx.save();
    switch (this.type) {
      case 'barrel': {
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        ctx.rotate(this.rotation);
        ctx.fillStyle = this.color;
        roundRect(ctx, -this.w / 2, -this.h / 2, this.w, this.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#3a260f';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-this.w / 2, -this.h * 0.15); ctx.lineTo(this.w / 2, -this.h * 0.15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-this.w / 2, this.h * 0.15); ctx.lineTo(this.w / 2, this.h * 0.15); ctx.stroke();
        break;
      }
      case 'rock': {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + this.h);
        ctx.lineTo(this.x + this.w * 0.1, this.y + this.h * 0.35);
        ctx.lineTo(this.x + this.w * 0.4, this.y);
        ctx.lineTo(this.x + this.w * 0.75, this.y + this.h * 0.2);
        ctx.lineTo(this.x + this.w, this.y + this.h * 0.6);
        ctx.lineTo(this.x + this.w * 0.9, this.y + this.h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(this.x + this.w * 0.4, this.y);
        ctx.lineTo(this.x + this.w * 0.55, this.y + this.h * 0.35);
        ctx.lineTo(this.x + this.w * 0.3, this.y + this.h * 0.4);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'log': {
        ctx.fillStyle = this.color;
        roundRect(ctx, this.x, this.y, this.w, this.h, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(this.x + (this.w / 4) * i, this.y);
          ctx.lineTo(this.x + (this.w / 4) * i, this.y + this.h);
          ctx.stroke();
        }
        // ramas rotas
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(this.x + this.w * 0.2, this.y);
        ctx.lineTo(this.x + this.w * 0.28, this.y - 14);
        ctx.lineTo(this.x + this.w * 0.34, this.y);
        ctx.fill();
        break;
      }
      case 'spike': {
        ctx.fillStyle = this.color;
        const teeth = 4;
        const tw = this.w / teeth;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + this.h);
        for (let i = 0; i < teeth; i++) {
          ctx.lineTo(this.x + tw * i + tw / 2, this.y);
          ctx.lineTo(this.x + tw * (i + 1), this.y + this.h);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(this.x, this.y + this.h - 6, this.w, 6);
        break;
      }
      case 'hangingTrap': {
        const swing = Math.sin(this.bob) * 6;
        ctx.strokeStyle = '#3a2c1e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 40);
        ctx.lineTo(this.x + swing, this.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(this.x + this.w, this.y - 40);
        ctx.lineTo(this.x + this.w + swing, this.y);
        ctx.stroke();
        ctx.fillStyle = this.color;
        roundRect(ctx, this.x + swing - 5, this.y, this.w + 10, this.h, 8);
        ctx.fill();
        ctx.fillStyle = '#7c7c7c';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(this.x + swing + (this.w / 4) * i, this.y + this.h, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }
    ctx.restore();
  }
}

class Gap {
  constructor(x, w, groundY) {
    this.x = x; this.w = w; this.groundY = groundY;
    this.markedForRemoval = false;
  }
  update(dt, speed) {
    this.x -= speed * dt;
    if (this.x + this.w < -50) this.markedForRemoval = true;
  }
  containsX(px) { return px >= this.x && px <= this.x + this.w; }
}

class MovingPlatform {
  constructor(x, w, groundY, amplitude, speedFactor) {
    this.x = x; this.w = w; this.h = 18;
    this.groundY = groundY;
    this.baseY = groundY - 70 - Math.random() * 40;
    this.amplitude = amplitude;
    this.speedFactor = speedFactor;
    this.phase = Math.random() * Math.PI * 2;
    this.y = this.baseY;
    this.markedForRemoval = false;
  }
  update(dt, speed, t) {
    this.x -= speed * dt;
    this.y = this.baseY + Math.sin(t * this.speedFactor + this.phase) * this.amplitude;
    if (this.x + this.w < -50) this.markedForRemoval = true;
  }
  containsX(px) { return px >= this.x && px <= this.x + this.w; }
  draw(ctx) {
    ctx.save();
    ctx.fillStyle = '#7a5a3a';
    roundRect(ctx, this.x, this.y, this.w, this.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 2;
    ctx.stroke();
    // cadenas decorativas
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.moveTo(this.x + 6, this.y - 20); ctx.lineTo(this.x + 6, this.y);
    ctx.moveTo(this.x + this.w - 6, this.y - 20); ctx.lineTo(this.x + this.w - 6, this.y);
    ctx.stroke();
    ctx.restore();
  }
}

class Coin {
  constructor(x, y) {
    this.x = x; this.y = y; this.r = 10;
    this.collected = false;
    this.markedForRemoval = false;
    this.spin = Math.random() * Math.PI * 2;
    this.vx = 0; this.vy = 0; // usado si es atraída por el imán
  }
  update(dt, speed, magnetTarget) {
    this.spin += dt * 6;
    if (magnetTarget) {
      const dx = magnetTarget.x - this.x;
      const dy = magnetTarget.y - this.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const pull = 900;
      this.vx = (dx / dist) * pull * dt;
      this.vy = (dy / dist) * pull * dt;
      this.x += this.vx;
      this.y += this.vy;
      if (dist < 22) this.collected = true;
    } else {
      this.x -= speed * dt;
    }
    if (this.x < -50) this.markedForRemoval = true;
  }
  getBounds() { return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 }; }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const squash = Math.abs(Math.cos(this.spin));
    ctx.scale(squash * 0.9 + 0.15, 1);
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath(); ctx.arc(0, 0, this.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98f14';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/* ---------- Gestor de obstáculos ---------- */
class ObstacleManager {
  constructor(groundY, canvasWidth) {
    this.groundY = groundY;
    this.canvasWidth = canvasWidth;
    this.obstacles = [];
    this.gaps = [];
    this.platforms = [];
    this.coins = [];
    this.distanceToNextSpawn = 500;
    this.elapsed = 0;
  }

  reset() {
    this.obstacles = []; this.gaps = []; this.platforms = []; this.coins = [];
    this.distanceToNextSpawn = 600;
    this.elapsed = 0;
  }

  /* Genera un patrón de monedas en arco */
  _spawnCoinArc(startX, startY, count = 5, spacing = 34, arcHeight = 60) {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const y = startY - Math.sin(t * Math.PI) * arcHeight;
      this.coins.push(new Coin(startX + i * spacing, y));
    }
  }

  update(dt, speed, difficulty, t) {
    this.elapsed += dt;
    this.distanceToNextSpawn -= speed * dt;

    if (this.distanceToNextSpawn <= 0) {
      this._spawnNext(speed, difficulty);
      // A mayor dificultad, el hueco entre obstáculos se reduce (con un mínimo)
      const minGap = Math.max(260, 480 - difficulty * 30);
      const maxGap = Math.max(minGap + 120, 720 - difficulty * 30);
      this.distanceToNextSpawn = minGap + Math.random() * (maxGap - minGap);
    }

    this.obstacles.forEach(o => o.update(dt, speed));
    this.gaps.forEach(g => g.update(dt, speed));
    this.platforms.forEach(p => p.update(dt, speed, t));
    this.obstacles = this.obstacles.filter(o => !o.markedForRemoval);
    this.gaps = this.gaps.filter(g => !g.markedForRemoval);
    this.platforms = this.platforms.filter(p => !p.markedForRemoval);
  }

  updateCoins(dt, speed, magnetTarget) {
    this.coins.forEach(c => c.update(dt, speed, magnetTarget));
    this.coins = this.coins.filter(c => !c.markedForRemoval && !c.collected);
  }

  _spawnNext(speed, difficulty) {
    const spawnX = this.canvasWidth + 60;
    const roll = Math.random();
    const gapChance = Math.min(0.12 + difficulty * 0.015, 0.32);

    if (roll < gapChance) {
      // Hueco en el suelo, a veces con plataforma móvil de rescate
      const gapWidth = 90 + Math.random() * 60 + difficulty * 4;
      this.gaps.push(new Gap(spawnX, gapWidth, this.groundY));
      if (Math.random() < 0.5) {
        this.platforms.push(new MovingPlatform(spawnX + gapWidth * 0.15, 70, this.groundY, 26, 1.4));
      }
      // Monedas guiando el salto sobre el hueco
      this._spawnCoinArc(spawnX + gapWidth * 0.15, this.groundY - 40, 4, gapWidth / 4, 50);
    } else {
      // Obstáculo normal sobre el suelo o trampa colgante
      const typeRoll = Math.random();
      let type;
      if (typeRoll < 0.22) type = 'barrel';
      else if (typeRoll < 0.44) type = 'rock';
      else if (typeRoll < 0.64) type = 'log';
      else if (typeRoll < 0.82) type = 'spike';
      else type = 'hangingTrap';

      this.obstacles.push(new Obstacle(type, spawnX, this.groundY));

      // A veces se añade una segunda pieza cercana para variar el ritmo
      if (difficulty > 2 && Math.random() < 0.25) {
        const secondType = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
        this.obstacles.push(new Obstacle(secondType, spawnX + 140 + Math.random() * 60, this.groundY));
      }
      // Monedas flotando encima como recompensa por saltar bien
      if (Math.random() < 0.6) {
        this._spawnCoinArc(spawnX - 10, this.groundY - 70, 3, 30, 40);
      }
    }

    // Monedas sueltas ocasionales en tramos libres
    if (Math.random() < 0.35) {
      const cx = spawnX + 250 + Math.random() * 150;
      this._spawnCoinArc(cx, this.groundY - 50, 5, 32, 70);
    }
  }

  /* Determina si hay un hueco bajo una coordenada X (sin soporte de plataforma) */
  isGapAt(px) {
    return this.gaps.some(g => g.containsX(px));
  }

  /* Devuelve la plataforma que sostiene a px, si existe */
  platformAt(px) {
    for (const p of this.platforms) {
      if (p.containsX(px)) return p;
    }
    return null;
  }

  draw(ctx) {
    this.gaps.forEach(g => {
      ctx.save();
      ctx.fillStyle = '#05070d';
      ctx.fillRect(g.x, g.groundY, g.w, 400);
      // borde del hueco
      ctx.fillStyle = '#1c2230';
      ctx.fillRect(g.x, g.groundY, 4, 400);
      ctx.fillRect(g.x + g.w - 4, g.groundY, 4, 400);
      ctx.restore();
    });
    this.platforms.forEach(p => p.draw(ctx));
    this.obstacles.forEach(o => o.draw(ctx));
    this.coins.forEach(c => c.draw(ctx));
  }
}
