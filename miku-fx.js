// Shared 60 FPS Hatsune Miku particle, musical-note & leek (aipo) animation for 1080x1920 overlays
(function () {
  const canvas = document.getElementById('miku-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;

  const symbols = ['♪', '♫', '✦', '✧'];
  const colors = ['#39C5BB', '#00F0FF', '#FF2E44', '#A6FFF8'];

  const particles = Array.from({ length: 40 }, () => spawn(true));

  function spawn(randomY) {
    const r = Math.random();
    const kind = r < 0.14 ? 'leek' : (r < 0.45 ? 'symbol' : 'dot');
    return {
      x: Math.random() * W,
      y: randomY ? Math.random() * H : H + 30,
      vy: -(0.35 + Math.random() * 0.8),
      vx: (Math.random() - 0.5) * 0.3,
      size: kind === 'leek' ? (28 + Math.random() * 14) : (kind === 'symbol' ? (16 + Math.random() * 14) : (2.5 + Math.random() * 4)),
      alpha: 0.25 + Math.random() * 0.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      symbol: kind === 'symbol' ? symbols[Math.floor(Math.random() * symbols.length)] : null,
      kind,
      rot: (Math.random() - 0.5) * 0.8,
      phase: Math.random() * Math.PI * 2
    };
  }

  function drawLeek(x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // White stalk
    ctx.fillStyle = '#F2FFF6';
    ctx.beginPath();
    ctx.roundRect(-s * 0.14, 0, s * 0.28, s * 0.85, s * 0.12);
    ctx.fill();
    // Green leaves
    ctx.fillStyle = '#7CE85B';
    ctx.beginPath();
    ctx.moveTo(-s * 0.14, 0);
    ctx.lineTo(-s * 0.42, -s * 0.78);
    ctx.lineTo(-s * 0.05, -s * 0.25);
    ctx.lineTo(s * 0.02, -s * 0.9);
    ctx.lineTo(s * 0.18, -s * 0.25);
    ctx.lineTo(s * 0.42, -s * 0.72);
    ctx.lineTo(s * 0.14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function tick(t) {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.vy;
      p.x += p.vx + Math.sin(t * 0.0012 + p.phase) * 0.22;

      if (p.y < -40) {
        particles[i] = spawn(false);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha * (0.75 + 0.25 * Math.sin(t * 0.003 + p.phase));
      if (p.kind === 'leek') {
        drawLeek(p.x, p.y, p.size, p.rot + Math.sin(t * 0.002 + p.phase) * 0.18);
      } else if (p.kind === 'symbol') {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.font = `700 ${p.size}px "Segoe UI", sans-serif`;
        ctx.fillText(p.symbol, p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
