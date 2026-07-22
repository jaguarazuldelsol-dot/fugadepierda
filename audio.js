/* ============================================
   AUDIO.JS
   Motor de sonido 100% procedural usando la Web Audio API.
   No se usan archivos de audio externos: todos los efectos
   se sintetizan en tiempo real con osciladores y ruido blanco.
   ============================================ */

class AudioEngine {
  constructor() {
    this.ctx = null;          // AudioContext (se crea al primer gesto del usuario)
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.enabled = true;
    this.musicNodes = [];     // osciladores del ambiente de fondo
    this.musicPlaying = false;
  }

  /* El AudioContext debe crearse tras una interacción del usuario
     (requisito de los navegadores modernos). Se llama en el primer click/tap. */
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.85;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.18;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.masterGain);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.enabled = !muted;
    if (this.masterGain) this.masterGain.gain.value = muted ? 0 : 0.85;
  }

  /* Crea un buffer de ruido blanco (para golpes, deslizamientos, viento) */
  _noiseBuffer(duration = 0.3) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buffer = this.ctx.createBuffer(1, len, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  _now() { return this.ctx ? this.ctx.currentTime : 0; }

  /* Tono simple con envolvente ADSR básica */
  _tone({ freq = 440, type = 'sine', duration = 0.15, glideTo = null, gain = 0.5, delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this._now() + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(glideTo, 1), t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  _noiseHit({ duration = 0.18, gain = 0.6, filterFreq = 1200, delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this._now() + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(duration);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    src.connect(filter).connect(g).connect(this.sfxGain);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  /* ---------- Efectos de sonido del juego ---------- */

  playJump() {
    this._tone({ freq: 340, glideTo: 620, type: 'square', duration: 0.16, gain: 0.35 });
  }

  playDoubleJump() {
    this._tone({ freq: 420, glideTo: 820, type: 'square', duration: 0.18, gain: 0.4 });
    this._tone({ freq: 620, glideTo: 1040, type: 'sine', duration: 0.15, gain: 0.25, delay: 0.04 });
  }

  playSlide() {
    this._noiseHit({ duration: 0.22, gain: 0.25, filterFreq: 900 });
  }

  playCoin() {
    this._tone({ freq: 880, type: 'triangle', duration: 0.09, gain: 0.3 });
    this._tone({ freq: 1320, type: 'triangle', duration: 0.14, gain: 0.28, delay: 0.06 });
  }

  playPowerup() {
    [660, 880, 1100, 1320].forEach((f, i) => {
      this._tone({ freq: f, type: 'sine', duration: 0.14, gain: 0.28, delay: i * 0.05 });
    });
  }

  playHit() {
    this._noiseHit({ duration: 0.3, gain: 0.55, filterFreq: 500 });
    this._tone({ freq: 160, glideTo: 60, type: 'sawtooth', duration: 0.3, gain: 0.4 });
  }

  playShieldBreak() {
    this._tone({ freq: 500, glideTo: 200, type: 'triangle', duration: 0.25, gain: 0.4 });
    this._noiseHit({ duration: 0.15, gain: 0.3, filterFreq: 2000 });
  }

  playGameOver() {
    [500, 400, 300, 200].forEach((f, i) => {
      this._tone({ freq: f, type: 'sawtooth', duration: 0.28, gain: 0.35, delay: i * 0.16 });
    });
  }

  playClick() {
    this._tone({ freq: 500, type: 'square', duration: 0.06, gain: 0.2 });
  }

  playRoar() {
    // Rugido grave del coloso: ruido filtrado + oscilador grave descendente
    this._noiseHit({ duration: 0.9, gain: 0.35, filterFreq: 350 });
    this._tone({ freq: 90, glideTo: 45, type: 'sawtooth', duration: 0.9, gain: 0.5 });
  }

  playFall() {
    this._tone({ freq: 500, glideTo: 60, type: 'sine', duration: 0.6, gain: 0.4 });
  }

  /* Ambiente de fondo: pad suave en bucle con dos osciladores desafinados */
  startMusic() {
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    const notes = [110, 146.8]; // A2, D3 - drone simple
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.detune.value = i === 0 ? -4 : 4;
      const g = this.ctx.createGain();
      g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.15, this._now() + 2);
      osc.connect(g).connect(this.musicGain);
      osc.start();
      this.musicNodes.push({ osc, g });
    });
  }

  stopMusic() {
    if (!this.musicPlaying) return;
    const t0 = this._now();
    this.musicNodes.forEach(({ osc, g }) => {
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      osc.stop(t0 + 0.7);
    });
    this.musicNodes = [];
    this.musicPlaying = false;
  }
}

// Instancia global única del motor de audio
const audioEngine = new AudioEngine();
