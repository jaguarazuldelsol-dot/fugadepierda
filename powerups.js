/* ============================================
   POWERUPS.JS
   Potenciadores originales: Escudo, Imán, Velocidad y Salto Mejorado.
   ============================================ */

const POWERUP_DEFS = {
  shield:  { color: '#78dcff', symbol: 'shield',  duration: 0,  label: 'Escudo' },
  magnet:  { color: '#ff6bd6', symbol: 'magnet',  duration: 8,  label: 'Imán' },
  speed:   { color: '#7bff8a', symbol: 'speed',   duration: 6,  label: 'Velocidad' },
  jump:    { color: '#ffd24d', symbol: 'jump',    duration: 8,  label: 'Salto+' }
};

class PowerUp {
  constructor(type, x, y) {
    this.type = type;
    this.x = x; this.y = y;
    this.r = 16;
    this.bob = Math.random() * Math.PI * 2;
    this.markedForRemoval = false;
    this.collected = false;
  }
  update(dt, speed) {
    this.x -= speed * dt;
    this.bob += dt * 4;
    if (this.x < -50) this.markedForRemoval = true;
  }
  getBounds() { return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 }; }
  draw(ctx) {
    const def = POWERUP_DEFS[this.type];
    const floatY = this.y + Math.sin(this.bob) * 5;
    // Aura pulsante
    const pulse = 1 + Math.sin(this.bob * 2) * 0.08;

    ctx.save();
    ctx.translate(this.x, floatY);
    ctx.beginPath();
    ctx.arc(0, 0, this.r * 1.45 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(def.color, 0.22);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, this.r, 0, Math.PI * 2);
    ctx.fillStyle = def.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#1a1a1a';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyphs = { shield: '\u2666', magnet: 'U', speed: '\u00bb', jump: '\u2191' };
    ctx.fillText(glyphs[this.type] || '?', 0, 1);
    ctx.restore();
  }
}

function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

class PowerUpManager {
  constructor(groundY, canvasWidth) {
    this.groundY = groundY;
    this.canvasWidth = canvasWidth;
    this.items = [];
    this.distanceToNextSpawn = 900;
  }

  reset() {
    this.items = [];
    this.distanceToNextSpawn = 900;
  }

  update(dt, speed) {
    this.distanceToNextSpawn -= speed * dt;
    if (this.distanceToNextSpawn <= 0) {
      const types = Object.keys(POWERUP_DEFS);
      const type = types[Math.floor(Math.random() * types.length)];
      const y = this.groundY - 60 - Math.random() * 70;
      this.items.push(new PowerUp(type, this.canvasWidth + 60, y));
      this.distanceToNextSpawn = 700 + Math.random() * 500;
    }
    this.items.forEach(p => p.update(dt, speed));
    this.items = this.items.filter(p => !p.markedForRemoval && !p.collected);
  }

  draw(ctx) {
    this.items.forEach(p => p.draw(ctx));
  }
}
