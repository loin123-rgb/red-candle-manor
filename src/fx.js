// 即時氛圍粒子層（山霧漂流、紅燭微燼、門縫紅光呼吸、地下花廳寒氣）
// 讓靜態油畫活起來，呈現劇本殺電影級懸疑沉浸感。

export class AtmosphereFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'mist'; // 'mist' | 'candle' | 'cellar' | 'fire' | 'warm'
    this.particles = [];
    this.raf = null;
    this.t = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.seedParticles();
    this.start();
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.seedParticles();
  }

  seedParticles() {
    this.particles = [];
    const count = this.mode === 'fire' ? 68 : this.mode === 'cellar' ? 46 : 36;
    for (let i = 0; i < count; i++) {
      this.particles.push(this.makeParticle(true));
    }
  }

  makeParticle(randomY = false) {
    const w = this.w || 1280;
    const h = this.h || 720;
    if (this.mode === 'fire') {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : h + 12,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -(0.8 + Math.random() * 1.9),
        r: 1.2 + Math.random() * 2.4,
        alpha: 0.35 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
      };
    }
    if (this.mode === 'cellar') {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : Math.random() * h * 0.4 + h * 0.45,
        vx: 0.15 + Math.random() * 0.42,
        vy: -(0.06 + Math.random() * 0.2),
        r: 1.5 + Math.random() * 3.2,
        alpha: 0.16 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
      };
    }
    if (this.mode === 'candle') {
      return {
        x: w * 0.22 + Math.random() * w * 0.56,
        y: randomY ? Math.random() * h : h * 0.72 + Math.random() * h * 0.24,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(0.18 + Math.random() * 0.45),
        r: 1 + Math.random() * 2,
        alpha: 0.22 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
      };
    }
    // mist / warm dust motes
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : Math.random() * h,
      vx: 0.12 + Math.random() * 0.28,
      vy: (Math.random() - 0.5) * 0.14,
      r: 1.2 + Math.random() * 2.5,
      alpha: 0.12 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
    };
  }

  start() {
    const loop = () => {
      this.t += 0.016;
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  draw() {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.w;
    const h = this.h;
    ctx.clearRect(0, 0, w, h);

    // Subtle atmospheric light wash per scene mood
    if (this.mode === 'candle') {
      const pulse = 0.22 + Math.sin(this.t * 3.6) * 0.045 + Math.sin(this.t * 9.1) * 0.02;
      const g = ctx.createRadialGradient(w * 0.5, h * 0.76, 12, w * 0.5, h * 0.76, Math.max(w, h) * 0.42);
      g.addColorStop(0, `rgba(235, 72, 42, ${pulse})`);
      g.addColorStop(0.5, `rgba(155, 28, 22, ${pulse * 0.35})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (this.mode === 'cellar') {
      const drift = Math.sin(this.t * 0.65) * 40;
      const g = ctx.createRadialGradient(w * 0.5 + drift, h * 0.74, 30, w * 0.5 + drift, h * 0.74, w * 0.55);
      g.addColorStop(0, 'rgba(150, 200, 220, 0.11)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (this.mode === 'mist') {
      const drift = Math.sin(this.t * 0.4) * 65;
      const g = ctx.createLinearGradient(0, h * 0.55, 0, h);
      g.addColorStop(0, 'rgba(130, 165, 178, 0)');
      g.addColorStop(1, 'rgba(130, 165, 178, 0.085)');
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
      ctx.fillStyle = 'rgba(180, 204, 212, 0.035)';
      ctx.beginPath();
      ctx.ellipse(w * 0.35 + drift, h * 0.82, w * 0.45, 75, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating dust / embers / frost motes
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.x += p.vx + Math.sin(this.t + p.phase) * 0.14;
      p.y += p.vy;
      if (p.x > w + 20) p.x = -20;
      if (p.x < -20) p.x = w + 20;
      if (p.y < -20 || p.y > h + 30) {
        this.particles[i] = this.makeParticle(false);
        continue;
      }

      const flicker = 0.65 + 0.35 * Math.sin(this.t * 2.4 + p.phase);
      const a = p.alpha * flicker;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      if (this.mode === 'fire' || this.mode === 'candle') {
        ctx.fillStyle = `rgba(255, 132, 74, ${a})`;
      } else if (this.mode === 'cellar') {
        ctx.fillStyle = `rgba(198, 228, 240, ${a})`;
      } else if (this.mode === 'warm') {
        ctx.fillStyle = `rgba(242, 208, 138, ${a})`;
      } else {
        ctx.fillStyle = `rgba(220, 226, 214, ${a})`;
      }
      ctx.fill();
    }
  }
}
