/* ============================================
   PLAYER.JS
   Clase del personaje jugable: un aventurero original
   con físicas de salto/doble salto/deslizamiento.
   El personaje se dibuja íntegramente con formas de Canvas
   (sin imágenes externas) para garantizar recursos propios.
   ============================================ */

class Player {
  constructor(groundY) {
    this.groundY = groundY;      // coordenada Y del suelo
    this.x = 150;                // posición horizontal fija en pantalla
    this.baseWidth = 40;
    this.standHeight = 74;
    this.slideHeight = 40;
    this.width = this.baseWidth;
    this.height = this.standHeight;
    this.y = this.groundY - this.height;

    this.vy = 0;                 // velocidad vertical
    this.gravity = 2600;         // px/s^2
    this.jumpForce = -980;
    this.doubleJumpForce = -820;

    this.grounded = true;
    this.onPlatform = null;      // referencia a plataforma móvil si aplica
    this.jumpsUsed = 0;
    this.maxJumps = 2;

    this.sliding = false;
    this.slideTimer = 0;
    this.slideDuration = 0.55;

    this.hurtFlash = 0;          // tiempo restante de parpadeo al recibir daño
    this.animTime = 0;

    // Estados de power-ups (controlados desde game.js / powerups.js)
    this.shield = false;
    this.jumpBoostTimer = 0;
    this.speedBoostTimer = 0;
    this.magnetTimer = 0;

    this.deathFalling = false;   // true si el jugador cayó en un hueco
    this.deathCaught = false;    // true si el Coloso lo atrapó
  }

  reset() {
    this.y = this.groundY - this.standHeight;
    this.vy = 0;
    this.grounded = true;
    this.onPlatform = null;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.hurtFlash = 0;
    this.shield = false;
    this.jumpBoostTimer = 0;
    this.speedBoostTimer = 0;
    this.magnetTimer = 0;
    this.deathFalling = false;
    this.deathCaught = false;
    this.height = this.standHeight;
  }

  jump() {
    if (this.jumpsUsed >= this.maxJumps) return false;
    const boosted = this.jumpBoostTimer > 0;
    if (this.jumpsUsed === 0) {
      this.vy = boosted ? this.jumpForce * 1.2 : this.jumpForce;
    } else {
      this.vy = boosted ? this.doubleJumpForce * 1.2 : this.doubleJumpForce;
    }
    this.jumpsUsed++;
    this.grounded = false;
    this.onPlatform = null;
    if (this.sliding) this.endSlide();
    return true;
  }

  startSlide() {
    if (!this.grounded || this.sliding) return;
    this.sliding = true;
    this.slideTimer = this.slideDuration;
    this.height = this.slideHeight;
    // Mantener los pies en el suelo al reducir la altura
    this.y = this.groundY - this.height;
  }

  endSlide() {
    if (!this.sliding) return;
    this.sliding = false;
    this.height = this.standHeight;
    this.y = this.groundY - this.height;
  }

  takeHit() {
    if (this.shield) {
      this.shield = false;
      this.hurtFlash = 0.4;
      return 'shield';
    }
    this.hurtFlash = 0.6;
    return 'hit';
  }

  /* Actualiza la física cada frame. dt en segundos.
     gapUnderPlayer: true si no hay suelo bajo la posición X actual.
     platformSupport: {y} de una plataforma móvil si el jugador está sobre una, o null. */
  update(dt, gapUnderPlayer, platformSupport) {
    this.animTime += dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.jumpBoostTimer > 0) this.jumpBoostTimer -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;
    if (this.magnetTimer > 0) this.magnetTimer -= dt;

    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.endSlide();
    }

    // Física vertical
    this.vy += this.gravity * dt;
    this.y += this.vy * dt;

    const effectiveGroundY = platformSupport ? platformSupport.y : this.groundY;

    if (platformSupport) {
      // Aterrizaje sobre plataforma móvil
      if (this.vy >= 0 && this.y + this.height >= platformSupport.y) {
        this.y = platformSupport.y - this.height;
        this.vy = 0;
        this.grounded = true;
        this.onPlatform = platformSupport;
        this.jumpsUsed = 0;
      }
    } else if (gapUnderPlayer) {
      // No hay suelo: si estaba en el suelo, empieza a caer al vacío
      this.onPlatform = null;
      if (this.grounded && this.y + this.height >= this.groundY - 1) {
        this.grounded = false;
        this.deathFalling = true; // cayendo al hueco
      }
    } else {
      this.onPlatform = null;
      if (this.y + this.height >= this.groundY) {
        this.y = this.groundY - this.height;
        this.vy = 0;
        this.grounded = true;
        this.jumpsUsed = 0;
      }
    }

    // Si cae fuera de la pantalla por un hueco, la lógica de game over
    // se dispara desde game.js comprobando this.y
  }

  getBounds() {
    // Hitbox ligeramente más pequeña que el sprite para un juego más justo
    const pad = 6;
    return {
      x: this.x + pad,
      y: this.y + pad,
      w: this.width - pad * 2,
      h: this.height - pad * 2
    };
  }

  /* Dibuja al aventurero con primitivas de canvas: capa+túnica, cabeza con
     bufanda, y piernas animadas mediante un ciclo senoidal simple. */
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    const flashing = this.hurtFlash > 0 && Math.floor(this.animTime * 20) % 2 === 0;
    if (flashing) ctx.globalAlpha = 0.4;

    const w = this.width, h = this.height;
    const legPhase = Math.sin(this.animTime * (this.sliding ? 0 : 16));

    // Sombra de contacto
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(w / 2, this.groundY - this.y + 6, w * 0.55, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.sliding) {
      // --- Postura deslizándose ---
      ctx.fillStyle = '#3d6ea5';
      roundRect(ctx, 0, h * 0.35, w * 1.15, h * 0.65, 10);
      ctx.fill();
      ctx.fillStyle = '#e8c39e';
      ctx.beginPath();
      ctx.ellipse(w * 1.05, h * 0.55, 12, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bufanda ondeando
      ctx.fillStyle = '#d1552c';
      ctx.beginPath();
      ctx.moveTo(w * 0.85, h * 0.45);
      ctx.quadraticCurveTo(w * 0.5, h * 0.3, w * 0.15, h * 0.5);
      ctx.lineTo(w * 0.2, h * 0.65);
      ctx.quadraticCurveTo(w * 0.55, h * 0.5, w * 0.85, h * 0.6);
      ctx.closePath();
      ctx.fill();
    } else {
      // --- Piernas (animación de correr) ---
      ctx.fillStyle = '#2b3a55';
      const legSwing = this.grounded ? legPhase * 10 : 6;
      roundRect(ctx, w * 0.28, h * 0.72 + Math.max(0, legSwing) * 0.3, 10, h * 0.28 - Math.max(0, legSwing) * 0.3, 4);
      ctx.fill();
      roundRect(ctx, w * 0.6, h * 0.72 - Math.min(0, legSwing) * 0.3, 10, h * 0.28 + Math.min(0, legSwing) * 0.3, 4);
      ctx.fill();

      // --- Torso / capa ---
      ctx.fillStyle = '#3d6ea5';
      roundRect(ctx, w * 0.12, h * 0.32, w * 0.76, h * 0.42, 8);
      ctx.fill();

      // Capa ondeante
      ctx.fillStyle = '#d1552c';
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h * 0.35);
      ctx.quadraticCurveTo(-w * 0.35, h * 0.55 + legPhase * 4, -w * 0.05, h * 0.95);
      ctx.lineTo(w * 0.2, h * 0.7);
      ctx.closePath();
      ctx.fill();

      // Brazos
      ctx.fillStyle = '#e8c39e';
      const armSwing = this.grounded ? -legPhase * 14 : -8;
      ctx.beginPath();
      ctx.ellipse(w * 0.15, h * 0.5 + armSwing * 0.4, 7, 16, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Cabeza
      ctx.fillStyle = '#e8c39e';
      ctx.beginPath();
      ctx.ellipse(w * 0.55, h * 0.2, 15, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Capucha
      ctx.fillStyle = '#2f4d78';
      ctx.beginPath();
      ctx.arc(w * 0.55, h * 0.16, 17, Math.PI, Math.PI * 2.15);
      ctx.fill();

      // Bufanda al viento
      ctx.fillStyle = '#d1552c';
      ctx.beginPath();
      ctx.moveTo(w * 0.72, h * 0.3);
      ctx.quadraticCurveTo(w * 1.05, h * 0.25 + legPhase * 3, w * 1.15, h * 0.45);
      ctx.lineTo(w * 0.95, h * 0.4);
      ctx.closePath();
      ctx.fill();
    }

    // Escudo visual si el power-up está activo
    if (this.shield) {
      ctx.strokeStyle = 'rgba(120,220,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, w * 0.85, h * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,220,255,0.12)';
      ctx.fill();
    }

    ctx.restore();
  }
}

/* Utilidad compartida para dibujar rectángulos con esquinas redondeadas */
function roundRect(ctx, x, y, w, h, r) {
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
