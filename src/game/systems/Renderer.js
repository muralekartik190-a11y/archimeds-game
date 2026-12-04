const PALETTE = {
  background: '#18272a',
  grid: 'rgba(177, 190, 166, .055)',
  ink: '#d8d1b9',
  muted: '#84928a',
  brass: '#d3a66d',
  dark: '#263638',
  water: '#779d9d'
};

export class Renderer {
  constructor(canvas, state, levels) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.state = state;
    this.levels = levels;
    if (!this.context) throw new Error('A 2D canvas rendering context is required.');
  }

  render() {
    const { context: ctx, state } = this;
    ctx.clearRect(0, 0, 960, 600);
    this.drawBackground(ctx);
    this.drawHeader(ctx);
    this.drawScene(ctx);
    this.drawFooter(ctx);
    this.drawCrank(ctx, state.crankAngle);
  }

  drawBackground(ctx) {
    ctx.fillStyle = PALETTE.background;
    ctx.fillRect(0, 0, 960, 600);
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    for (let x = 32; x < 960; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 600); ctx.stroke();
    }
    for (let y = 24; y < 600; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(960, y); ctx.stroke();
    }
    const glow = ctx.createRadialGradient(485, 322, 20, 485, 322, 400);
    glow.addColorStop(0, 'rgba(103, 137, 124, .11)');
    glow.addColorStop(1, 'rgba(24, 39, 42, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 960, 600);
  }

  drawHeader(ctx) {
    const level = this.levels.getCurrentLevel();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText('ARCHIMEDES WORKSHOP     /     FIELD STUDY', 56, 49);
    ctx.textAlign = 'right';
    ctx.fillText(`PLATE  0${this.state.levelIndex + 1}  /  05`, 904, 49);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(216, 209, 185, .2)';
    ctx.beginPath(); ctx.moveTo(56, 65); ctx.lineTo(904, 65); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'italic 27px "Playfair Display", Georgia, serif';
    ctx.fillText(level.title, 56, 105);
    ctx.fillStyle = level.color;
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText(level.subtitle.toUpperCase(), 57, 128);
  }

  drawScene(ctx) {
    const level = this.levels.getCurrentLevel();
    ctx.save();
    ctx.strokeStyle = 'rgba(211, 166, 109, .7)';
    ctx.fillStyle = PALETTE.dark;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.strokeRect(126, 181, 708, 301);
    ctx.setLineDash([]);

    this.drawGround(ctx);
    this.drawMachine(ctx, level.scene);
    this.drawAnnotation(ctx, level.scene);
    ctx.restore();
  }

  drawGround(ctx) {
    ctx.fillStyle = '#293a38';
    ctx.fillRect(126, 435, 708, 47);
    ctx.strokeStyle = 'rgba(211, 166, 109, .6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(126, 435); ctx.lineTo(834, 435); ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 229, 217, .13)';
    ctx.lineWidth = 1;
    for (let x = 145; x < 825; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, 448); ctx.lineTo(x - 13, 472); ctx.stroke();
    }
  }

  drawMachine(ctx, scene) {
    const accent = scene === 'mirror' ? '#d3a66d' : scene === 'garden' ? '#83a398' : '#b58e63';
    ctx.strokeStyle = '#a8a68f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(340, 435); ctx.lineTo(340, 260); ctx.lineTo(618, 260); ctx.lineTo(618, 435); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    ctx.beginPath(); ctx.moveTo(351, 276); ctx.lineTo(606, 276); ctx.stroke();

    ctx.fillStyle = '#344747';
    ctx.fillRect(689, 355, 102, 80);
    ctx.strokeStyle = '#83a398';
    ctx.lineWidth = 2;
    ctx.strokeRect(689, 355, 102, 80);
    ctx.fillStyle = 'rgba(119, 157, 157, .55)';
    ctx.fillRect(692, 385, 96, 47);
    ctx.strokeStyle = 'rgba(195, 220, 205, .6)';
    ctx.beginPath(); ctx.moveTo(692, 385); ctx.quadraticCurveTo(715, 379, 740, 385); ctx.quadraticCurveTo(766, 391, 788, 385); ctx.stroke();

    ctx.fillStyle = '#b7ac91';
    ctx.fillRect(456, 281, 31, 48);
    ctx.strokeStyle = '#d3a66d';
    ctx.strokeRect(456, 281, 31, 48);
    ctx.fillStyle = '#d8d1b9';
    ctx.font = '9px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOAD', 472, 308);

    ctx.strokeStyle = '#d3a66d';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(471, 261); ctx.lineTo(471, 240); ctx.lineTo(597, 240); ctx.lineTo(597, 330); ctx.stroke();

    ctx.save();
    ctx.translate(650, 395);
    ctx.rotate(scene === 'wind' ? -0.22 : scene === 'mirror' ? 0.18 : -0.55);
    ctx.fillStyle = '#9b8a69';
    ctx.fillRect(-10, -70, 20, 140);
    ctx.strokeStyle = '#d3a66d';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, -70, 20, 140);
    for (let y = -53; y < 55; y += 22) {
      ctx.beginPath(); ctx.moveTo(-10, y); ctx.lineTo(10, y + 18); ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#84928a';
    ctx.beginPath(); ctx.arc(597, 240, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(471, 240, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = 'left';
  }

  drawAnnotation(ctx, scene) {
    const labels = {
      lift: ['FULCRUM', 'LOAD', 'RESERVOIR'],
      garden: ['LEVER ARM', 'WATER SCREW', 'IRRIGATION'],
      mirror: ['SUN TRACKER', 'REFLECTOR', 'CATCH BASIN'],
      wind: ['SAIL', 'DRIVE SHAFT', 'WATER SCREW'],
      exchange: ['COMPOUND LEVER', 'DRIVE SHAFT', 'RESERVOIR']
    };
    const names = labels[scene];
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillStyle = '#9caa9e';
    ctx.fillText(names[0], 350, 223);
    ctx.fillText(names[1], 630, 312);
    ctx.fillText(names[2], 701, 346);
    ctx.strokeStyle = 'rgba(211, 166, 109, .5)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(385, 228); ctx.lineTo(464, 239); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(643, 317); ctx.lineTo(650, 329); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(758, 350); ctx.lineTo(758, 355); ctx.stroke();
  }

  drawCrank(ctx, angle) {
    const x = 292;
    const y = 349;
    ctx.strokeStyle = '#c9b58e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 435); ctx.lineTo(x, y); ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = '#d3a66d';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -55); ctx.stroke();
    ctx.fillStyle = '#d3a66d';
    ctx.beginPath(); ctx.arc(0, -55, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#c7b897';
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#18272a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillText('A', 275, 299);
    ctx.fillText('D', 303, 299);
  }

  drawFooter(ctx) {
    ctx.strokeStyle = 'rgba(216, 209, 185, .2)';
    ctx.beginPath(); ctx.moveTo(56, 514); ctx.lineTo(904, 514); ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillText('A STUDY IN SIMPLE MACHINES', 56, 535);
    ctx.textAlign = 'right';
    ctx.fillText('SELECT A PLATE TO EXPLORE', 904, 535);
    this.levels.getLevels().forEach((level, index) => {
      const x = 56 + index * 174;
      const selected = index === this.state.levelIndex;
      ctx.fillStyle = selected ? level.color : '#455452';
      ctx.fillRect(x, 552, 152, 3);
      ctx.fillStyle = selected ? PALETTE.ink : PALETTE.muted;
      ctx.font = '9px "DM Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`0${index + 1}   ${level.title.toUpperCase()}`, x, 570);
    });
  }
}
