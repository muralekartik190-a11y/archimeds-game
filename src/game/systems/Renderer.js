import {
  ALIGNMENT_MIRRORS,
  FINALE_MIRRORS,
  MIRROR_PANEL,
  MIRROR_SWITCH,
  WIND_MIRROR_LEVEL_INDEX
} from './MirrorSystem.js';

const PALETTE = {
  ink: '#f0dfbd',
  muted: '#c4b99e',
  brass: '#d3a66d',
  wood: '#805437',
  water: '#75a9a4'
};

const SCENES = {
  lift: {
    sky: ['#bf9771', '#ead0a0', '#7a6950'],
    far: '#a47e60',
    near: '#78674a',
    accent: '#e0b979',
    water: '#71a4a0',
    glow: 'rgba(255, 215, 147, .2)'
  },
  garden: {
    sky: ['#7f9d83', '#d2ca91', '#536d54'],
    far: '#718a66',
    near: '#536849',
    accent: '#b3c27e',
    water: '#77b4a1',
    glow: 'rgba(210, 225, 160, .18)'
  },
  mirror: {
    sky: ['#c48158', '#edc57d', '#87604c'],
    far: '#ad7658',
    near: '#765548',
    accent: '#f0c77e',
    water: '#75a9a4',
    glow: 'rgba(255, 214, 137, .24)'
  },
  wind: {
    sky: ['#718d9a', '#c4c6a9', '#586e70'],
    far: '#71848a',
    near: '#53686a',
    accent: '#e2c28e',
    water: '#73a6a8',
    glow: 'rgba(218, 228, 205, .2)'
  },
  exchange: {
    sky: ['#a97668', '#dfb38c', '#6f5b50'],
    far: '#976d5a',
    near: '#675344',
    accent: '#e1ad76',
    water: '#73a5a2',
    glow: 'rgba(244, 191, 135, .2)'
  }
};

export class Renderer {
  constructor(canvas, state, levels, collisions) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.state = state;
    this.levels = levels;
    this.collisions = collisions;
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
    this.drawPumpStallStatus(ctx);
    if (state.collisionDebug) this.drawCollisionDebug(ctx);
    if (state.campaignVictory) this.drawCampaignVictory(ctx);
  }

  drawCollisionDebug(ctx) {
    const geometry = this.collisions.getDebugGeometry(this.state);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 91, 82, .88)';
    ctx.fillStyle = 'rgba(255, 91, 82, .12)';
    for (const [start, end] of geometry.segments) {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    for (const rectangle of geometry.rectangles) {
      ctx.strokeRect(rectangle.left, rectangle.top, rectangle.width, rectangle.height);
    }
    for (const circle of geometry.circles) {
      ctx.beginPath();
      ctx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#fff4a8';
    ctx.fillStyle = '#fff4a8';
    for (const contact of geometry.contacts) {
      ctx.beginPath();
      ctx.arc(contact.point.x, contact.point.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(contact.point.x, contact.point.y);
      ctx.lineTo(contact.point.x + contact.normal.x * 14, contact.point.y + contact.normal.y * 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBackground(ctx) {
    const level = this.levels.getCurrentLevel();
    const colors = SCENES[level.scene];
    const sky = ctx.createLinearGradient(0, 0, 0, 490);
    sky.addColorStop(0, colors.sky[0]);
    sky.addColorStop(.42, colors.sky[1]);
    sky.addColorStop(1, colors.sky[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 600);

    const glow = ctx.createRadialGradient(716, 230, 8, 716, 230, 360);
    glow.addColorStop(0, colors.glow);
    glow.addColorStop(1, 'rgba(30, 35, 31, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(126, 181, 708, 301);

    ctx.fillStyle = 'rgba(255, 237, 199, .16)';
    ctx.beginPath();
    ctx.arc(716, 235, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 208, .72)';
    ctx.beginPath();
    ctx.arc(716, 235, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHeader(ctx) {
    const level = this.levels.getCurrentLevel();
    ctx.fillStyle = 'rgba(255, 239, 210, .78)';
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText('ARCHIMEDES WORKSHOP     /     FIELD STUDY', 56, 49);
    ctx.textAlign = 'right';
    ctx.fillText(`PLATE  0${this.state.levelIndex + 1}  /  05`, 904, 49);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(255, 239, 210, .34)';
    ctx.beginPath(); ctx.moveTo(56, 65); ctx.lineTo(904, 65); ctx.stroke();
    ctx.fillStyle = '#fff0d3';
    ctx.font = 'italic 27px "Playfair Display", Georgia, serif';
    ctx.fillText(level.title, 56, 105);
    ctx.fillStyle = level.color;
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText(level.subtitle.toUpperCase(), 57, 128);
    const pumpRpm = this.state.screwAngularVelocity * 60 / (Math.PI * 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = level.color;
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText(`SCREW  ${pumpRpm.toFixed(1)} RPM`, 904, 105);
    ctx.fillStyle = this.state.screwPumpFlowRate > 0 ? '#fff0d3' : 'rgba(255, 239, 210, .68)';
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillText(this.state.screwPumpFlowRate > 0 ? 'LIFTING' : 'STANDBY', 904, 128);
    if (this.state.levelTimeLimit > 0) {
      ctx.fillStyle = this.state.levelFailed ? '#ff8b69' : 'rgba(255, 239, 210, .82)';
      ctx.fillText(
        this.state.levelFailed ? 'TIME EXPIRED' : `TIME  ${Math.ceil(this.state.levelTimeRemaining)}s`,
        904,
        154
      );
    }
    ctx.textAlign = 'left';
    this.drawWindIndicator(ctx);
  }

  drawWindIndicator(ctx) {
    const strength = Math.max(0, Math.min(1, this.state.windStrength));
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillStyle = 'rgba(255, 239, 210, .82)';
    ctx.fillText('WIND', 56, 154);
    ctx.strokeStyle = 'rgba(255, 239, 210, .52)';
    ctx.lineWidth = 1;
    ctx.strokeRect(96.5, 147.5, 72, 7);
    ctx.fillStyle = '#d5b67b';
    ctx.fillRect(98, 149, 69 * strength, 4);

    ctx.save();
    ctx.translate(188, 151);
    ctx.rotate(this.state.windDirection);
    ctx.strokeStyle = '#fff0d3';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.lineTo(3, -3);
    ctx.moveTo(7, 0);
    ctx.lineTo(3, 3);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 239, 210, .9)';
    ctx.fillText(`${Math.round(strength * 100)}%`, 202, 154);
    const warning = this.state.windWarning;
    const levelFiveHazard = this.state.levelIndex === 4
      && (this.state.windLull || this.state.windStrength > 0.88);
    const warningPulse = this.state.windLull || Boolean(warning);
    ctx.globalAlpha = warningPulse ? 0.58 + (Math.sin(this.state.elapsedTime * 7) + 1) * 0.21 : 1;
    ctx.fillStyle = warning || levelFiveHazard ? '#ff8b69' : 'rgba(255, 239, 210, .68)';
    const status = warning
      ? `${warning} ${Math.ceil(this.state.windWarningSeconds)}s`
      : this.state.levelIndex === 4 && this.state.windLull
        ? 'DEEP LULL · HOLD MOMENTUM'
        : this.state.levelIndex === 4 && this.state.windStrength > 0.88
          ? 'SEVERE GUST'
      : this.state.windLull
        ? 'LOW WIND'
        : this.state.windGustState.toUpperCase();
    ctx.fillText(status, 246, 154);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawPumpStallStatus(ctx) {
    const { pumpStalled, pumpStallWarning, pumpStallRisk } = this.state;
    if (!pumpStalled && !pumpStallWarning && this.state.levelIndex !== 4) return;

    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = '9px "DM Mono", monospace';
    if (pumpStalled || pumpStallWarning) {
      ctx.fillStyle = pumpStalled ? '#ff8b69' : '#f0c77e';
      ctx.fillText(pumpStalled ? 'PUMP STALLED — TURN TO RECOVER' : 'LOW MOMENTUM — STALL RISK', 904, 169);
      ctx.fillStyle = 'rgba(255, 239, 210, .26)';
      ctx.fillRect(804, 174, 100, 3);
      ctx.fillStyle = pumpStalled ? '#ff8b69' : '#f0c77e';
      ctx.fillRect(804, 174, 100 * pumpStallRisk, 3);
    }
    if (this.state.levelIndex === 4) {
      ctx.fillStyle = this.state.secondaryPumpWarning ? '#ff8b69' : '#d5e2a2';
      const message = this.state.secondaryPumpActive
        ? `SECOND SCREW WINDOW · ${this.state.secondaryPumpWindowRemaining.toFixed(1)}s`
        : `SECOND SCREW PAUSED · OPENS IN ${this.state.secondaryPumpWindowRemaining.toFixed(1)}s`;
      ctx.fillText(message, 904, 185);
    }
    ctx.restore();
  }

  drawScene(ctx) {
    const level = this.levels.getCurrentLevel();
    const colors = SCENES[level.scene];
    const time = this.state.elapsedTime;
    ctx.save();
    ctx.beginPath();
    ctx.rect(126, 181, 708, 301);
    ctx.clip();

    this.drawLandscape(ctx, colors, level.scene, time);
    this.drawWorkshop(ctx, colors);
    this.drawMachine(ctx, colors, level.scene, time);
    this.drawGround(ctx, colors);
    this.drawParticles(ctx, level.scene, time);
    this.drawAnnotation(ctx, colors);
    if (this.state.levelIndex === 3 || this.state.levelIndex === 4) {
      this.drawMirrorArray(ctx);
    } else if (level.scene === 'mirror' || this.state.levelIndex === WIND_MIRROR_LEVEL_INDEX) {
      this.drawMirrorSystem(ctx);
    }

    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 232, 190, .32)';
    ctx.lineWidth = 1;
    ctx.strokeRect(126.5, 181.5, 707, 300);
  }

  drawLandscape(ctx, colors, scene, time) {
    ctx.fillStyle = colors.far;
    ctx.beginPath();
    ctx.moveTo(126, 369);
    ctx.bezierCurveTo(224, 317, 280, 354, 356, 322);
    ctx.bezierCurveTo(434, 288, 489, 348, 558, 320);
    ctx.bezierCurveTo(636, 289, 714, 324, 834, 291);
    ctx.lineTo(834, 435);
    ctx.lineTo(126, 435);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = colors.near;
    ctx.beginPath();
    ctx.moveTo(126, 389);
    ctx.bezierCurveTo(221, 358, 264, 392, 347, 359);
    ctx.bezierCurveTo(426, 329, 492, 382, 582, 350);
    ctx.bezierCurveTo(678, 320, 752, 367, 834, 340);
    ctx.lineTo(834, 435);
    ctx.lineTo(126, 435);
    ctx.closePath();
    ctx.fill();

    this.drawDistantMill(ctx, 207, 337, .46, time);
    this.drawDistantMill(ctx, 747, 321, .34, time * .8);
    if (scene === 'garden') {
      for (let x = 170; x < 824; x += 74) {
        const height = 13 + (x % 3) * 4;
        ctx.strokeStyle = 'rgba(218, 215, 151, .35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 397);
        ctx.quadraticCurveTo(x + 3, 397 - height, x + 8, 392);
        ctx.moveTo(x + 8, 399);
        ctx.quadraticCurveTo(x + 15, 385, x + 18, 389);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(250, 224, 176, .18)';
      for (let i = 0; i < 13; i++) {
        const x = 148 + i * 57;
        ctx.fillRect(x, 367 + (i % 3) * 8, 24 + (i % 4) * 7, 1);
      }
    }

    ctx.fillStyle = 'rgba(255, 234, 195, .14)';
    ctx.fillRect(126, 181, 708, 2);
  }

  drawDistantMill(ctx, x, y, scale, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(49, 58, 48, .55)';
    ctx.beginPath();
    ctx.moveTo(-8, 25); ctx.lineTo(-5, -12); ctx.lineTo(5, -12); ctx.lineTo(8, 25);
    ctx.closePath(); ctx.fill();
    ctx.translate(0, -13);
    ctx.rotate(time * .35);
    ctx.strokeStyle = 'rgba(49, 58, 48, .6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -25); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -23); ctx.lineTo(4, -23); ctx.stroke();
    }
    ctx.restore();
  }

  drawWorkshop(ctx, colors) {
    const woodLight = '#c99a61';
    const wood = '#8b5e3b';
    const woodShadow = '#573f30';

    ctx.fillStyle = 'rgba(43, 42, 34, .18)';
    ctx.beginPath();
    ctx.ellipse(493, 434, 292, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Workshop frame and rafters
    ctx.strokeStyle = woodShadow;
    ctx.lineWidth = 12;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(326, 435); ctx.lineTo(326, 269); ctx.lineTo(468, 226);
    ctx.lineTo(620, 269); ctx.lineTo(620, 435);
    ctx.stroke();
    ctx.strokeStyle = woodLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(326, 269); ctx.lineTo(468, 226); ctx.lineTo(620, 269);
    ctx.moveTo(339, 276); ctx.lineTo(339, 427);
    ctx.moveTo(607, 276); ctx.lineTo(607, 427);
    ctx.stroke();

    ctx.fillStyle = wood;
    ctx.fillRect(315, 264, 316, 12);
    ctx.fillStyle = woodLight;
    ctx.fillRect(315, 263, 316, 3);
    ctx.fillStyle = '#d7b17a';
    ctx.fillRect(332, 295, 15, 10);
    ctx.fillRect(599, 295, 15, 10);

    // Raised work deck and timber legs
    this.drawPlank(ctx, 335, 378, 174, 13, woodLight);
    ctx.fillStyle = woodShadow;
    ctx.fillRect(350, 390, 9, 45);
    ctx.fillRect(486, 390, 9, 45);
    ctx.fillStyle = '#a87548';
    ctx.fillRect(350, 390, 3, 45);
    ctx.fillRect(486, 390, 3, 45);
    ctx.fillStyle = woodShadow;
    ctx.fillRect(344, 431, 21, 5);
    ctx.fillRect(480, 431, 21, 5);

    // Decorative wind-powered sculpture tower
    ctx.fillStyle = woodShadow;
    ctx.beginPath();
    ctx.moveTo(754, 436); ctx.lineTo(773, 255); ctx.lineTo(786, 255); ctx.lineTo(810, 436);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#bd8b55';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(780, 267); ctx.lineTo(760, 425);
    ctx.moveTo(780, 267); ctx.lineTo(801, 425);
    ctx.moveTo(768, 354); ctx.lineTo(793, 354);
    ctx.stroke();
    this.drawWindWheel(ctx, 780, 253, this.state.windWheelAngle, colors.accent);

    // Lanterns and hanging workshop details
    ctx.strokeStyle = 'rgba(75, 52, 37, .82)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(368, 276); ctx.lineTo(368, 301); ctx.stroke();
    ctx.fillStyle = 'rgba(246, 202, 119, .76)';
    ctx.fillRect(361, 301, 14, 18);
    ctx.fillStyle = 'rgba(255, 227, 159, .4)';
    ctx.fillRect(364, 304, 8, 11);

    ctx.strokeStyle = 'rgba(239, 209, 157, .45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(347, 286); ctx.lineTo(597, 286);
    ctx.stroke();
    ctx.fillStyle = wood;
    ctx.fillRect(459, 225, 18, 10);
    ctx.fillStyle = woodLight;
    ctx.fillRect(459, 225, 18, 3);
  }

  drawWindWheel(ctx, x, y, angle, accent) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = i % 2 ? '#f0d7a4' : accent;
      ctx.strokeStyle = 'rgba(91, 63, 39, .7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.quadraticCurveTo(11, -22, 3, -44);
      ctx.quadraticCurveTo(-4, -30, -3, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -39); ctx.stroke();
    }
    ctx.fillStyle = '#e8c48a';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#654a35';
    ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawMachine(ctx, colors, scene, time) {
    const brass = colors.accent;
    const woodDark = '#594433';

    // Main lift lever, pivot, and counterweight
    ctx.strokeStyle = '#674b35';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(471, 240); ctx.lineTo(471, 261); ctx.stroke();
    ctx.strokeStyle = '#deb77b';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(471, 258); ctx.lineTo(471, 240); ctx.lineTo(597, 240); ctx.lineTo(597, 327); ctx.stroke();
    ctx.fillStyle = '#86603f';
    ctx.fillRect(456, 281, 31, 48);
    ctx.fillStyle = '#d1a96e';
    ctx.fillRect(460, 284, 23, 40);
    ctx.strokeStyle = 'rgba(93, 66, 43, .8)';
    ctx.lineWidth = 1;
    for (let y = 291; y <= 317; y += 8) {
      ctx.beginPath(); ctx.moveTo(461, y); ctx.lineTo(482, y); ctx.stroke();
    }
    ctx.fillStyle = '#fff0d3';
    ctx.font = '8px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOAD', 471, 308);

    // Upper cistern and lower receiving basin
    this.drawCistern(ctx, 662, 278, 111, 44, colors);
    this.drawBasin(ctx, 684, 373, 119, 62, colors, time);

    // Outlet trough and pipework
    ctx.strokeStyle = '#744e35';
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(597, 304); ctx.lineTo(597, 337); ctx.lineTo(682, 337); ctx.lineTo(682, 300);
    ctx.stroke();
    ctx.strokeStyle = '#d3a66d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(597, 304); ctx.lineTo(597, 337); ctx.lineTo(682, 337); ctx.lineTo(682, 300);
    ctx.stroke();
    if (this.state.levelIndex >= 2 && this.state.levelIndex <= 4) this.drawSecondaryLiftRoute(ctx);
    if (this.state.levelIndex === 3 || this.state.levelIndex === 4) this.drawWindBaffle(ctx);
    if (this.state.levelIndex === 4) {
      this.drawFinaleSecondaryScrew(ctx);
      this.drawFinaleTimingGate(ctx, time);
    }
    if (this.state.screwPumpFlowRate > 0) {
      ctx.fillStyle = '#79b2ac';
      ctx.fillRect(603, 331, 72, 4);
      ctx.fillStyle = 'rgba(218, 247, 215, .72)';
      ctx.fillRect(605, 331, 67, 1);
    }

    // The shaft axis stays fixed; only the flights rotate around it.
    ctx.strokeStyle = '#684b34';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(624, 354); ctx.lineTo(700, 360); ctx.stroke();
    this.drawScrew(ctx);
    this.drawWaterParcels(ctx, colors);
    this.drawDeliveryEffects(ctx);

    // Drive shaft and meshing gears
    ctx.strokeStyle = '#9a714c';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(570, 354); ctx.lineTo(624, 354); ctx.stroke();
    this.drawGear(ctx, 570, 354, 24, 12, this.state.crankAngle, brass, woodDark);
    this.drawGear(ctx, 616, 354, 14, 10, this.state.pinionAngle, '#e0bd82', woodDark);
    ctx.fillStyle = '#dbc08e';
    ctx.beginPath(); ctx.arc(597, 240, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = woodDark;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(597, 240, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#efd29b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(471, 240, 8, 0, Math.PI * 2); ctx.stroke();

    // Bolts and small mechanical fittings
    ctx.fillStyle = '#efd49f';
    [[340, 276], [607, 276], [340, 427], [607, 427], [471, 240], [597, 240]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    });

    if (scene === 'garden') this.drawVines(ctx, time);
  }

  drawCistern(ctx, x, y, width, height, colors) {
    ctx.fillStyle = '#654a36';
    ctx.fillRect(x - 5, y + height - 2, width + 10, 8);
    ctx.fillStyle = '#9a6d45';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#bd8d58';
    ctx.fillRect(x + 4, y + 5, width - 8, height - 8);
    if (this.state.levelIndex === 2 || this.state.levelIndex === 3) {
      const cells = [
        { x: x + 7, width: 44 },
        { x: x + 64, width: width - 71 }
      ];
      this.state.cisternWaterLevels.forEach((level, index) => {
        const { x: cellX, width: cellWidth } = cells[index];
        const waterHeight = Math.max(0, (height - 25) * level);
        const waterTop = y + height - 4 - waterHeight;
        ctx.fillStyle = colors.water;
        ctx.fillRect(cellX, waterTop, cellWidth, waterHeight);
        if (waterHeight > 0) {
          ctx.fillStyle = 'rgba(231, 248, 218, .58)';
          ctx.fillRect(cellX + 1, waterTop, cellWidth - 2, 2);
        }
      });
    } else {
      const waterHeight = Math.max(0, (height - 25) * this.state.upperWaterLevel);
      const waterTop = y + height - 4 - waterHeight;
      ctx.fillStyle = colors.water;
      ctx.fillRect(x + 7, waterTop, width - 14, waterHeight);
      if (waterHeight > 0) {
        ctx.fillStyle = 'rgba(231, 248, 218, .58)';
        ctx.fillRect(x + 8, waterTop, width - 16, 2);
      }
    }
    ctx.strokeStyle = '#654a36';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);
    ctx.fillStyle = '#d1a36a';
    if (this.state.levelIndex === 2 || this.state.levelIndex === 3) {
      ctx.fillRect(x - 4, y - 4, 80, 7);
      ctx.fillRect(x + 88, y - 4, width - 84, 7);
      ctx.fillStyle = '#e2bd82';
      ctx.fillRect(x - 4, y - 4, 80, 2);
      ctx.fillRect(x + 88, y - 4, width - 84, 2);
    } else {
      ctx.fillRect(x - 4, y - 4, width + 8, 7);
      ctx.fillStyle = '#e2bd82';
      ctx.fillRect(x - 4, y - 4, width + 8, 2);
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#724f36';
      ctx.fillRect(x + 17 + i * 24, y + 4, 2, height - 9);
    }
    if (this.state.levelIndex === 2 || this.state.levelIndex === 3) {
      ctx.fillStyle = '#654a35';
      ctx.fillRect(x + 56, y + 4, 4, height - 8);
      ctx.fillStyle = '#fff0d3';
      ctx.font = '7px "DM Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('A', x + width * .25, y + 15);
      ctx.fillText('B', x + width * .75, y + 15);
      ctx.textAlign = 'left';
    }
  }

  drawBasin(ctx, x, y, width, height, colors, time) {
    ctx.fillStyle = '#634832';
    ctx.fillRect(x, y + 8, width, height - 8);
    ctx.fillStyle = '#aa784a';
    ctx.fillRect(x + 5, y + 12, width - 10, height - 16);
    const zoneLevels = this.state.levelIndex === 2 || this.state.levelIndex === 3
      ? this.state.waterCollectionZones.map((zone) => zone.waterLevel)
      : [this.state.lowerWaterLevel];
    if (this.state.levelIndex === 2 || this.state.levelIndex === 3) {
      const cellWidth = (width - 22) / 2;
      zoneLevels.forEach((level, index) => {
        const cellX = x + 8 + index * (cellWidth + 6);
        const waterHeight = Math.max(0, (height - 24) * level);
        const waterTop = y + height - 6 - waterHeight;
        ctx.fillStyle = colors.water;
        ctx.fillRect(cellX, waterTop, cellWidth, waterHeight);
        ctx.strokeStyle = 'rgba(225, 246, 211, .68)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cellX, waterTop);
        ctx.quadraticCurveTo(cellX + cellWidth / 2, waterTop - 2 + Math.sin(time * 2 + index) * 1.5, cellX + cellWidth, waterTop);
        ctx.stroke();
      });
      ctx.fillStyle = '#694b34';
      ctx.fillRect(x + width / 2 - 2, y + 8, 4, height - 8);
      ctx.fillStyle = '#fff0d3';
      ctx.font = '7px "DM Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('COLLECT A', x + width * .25, y + 19);
      ctx.fillText('COLLECT B', x + width * .75, y + 19);
      ctx.textAlign = 'left';
    } else {
      const waterHeight = Math.max(0, (height - 24) * this.state.lowerWaterLevel);
      const waterTop = y + height - 6 - waterHeight;
      ctx.fillStyle = colors.water;
      ctx.fillRect(x + 8, waterTop, width - 16, waterHeight);
    }
    const waterHeight = Math.max(0, (height - 24) * this.state.lowerWaterLevel);
    const waterTop = y + height - 6 - waterHeight;
    if (this.state.levelIndex !== 2 && this.state.levelIndex !== 3) {
      ctx.fillStyle = 'rgba(225, 246, 211, .68)';
      ctx.beginPath();
      ctx.moveTo(x + 8, waterTop);
      ctx.quadraticCurveTo(x + 32, waterTop - 2 + Math.sin(time * 2) * 1.5, x + 56, waterTop);
      ctx.quadraticCurveTo(x + 82, waterTop + 3 + Math.sin(time * 2 + 1) * 1.5, x + width - 8, waterTop);
      ctx.strokeStyle = 'rgba(225, 246, 211, .68)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.strokeStyle = '#694b34';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 8); ctx.lineTo(x - 2, y + height);
    ctx.lineTo(x + width + 2, y + height); ctx.lineTo(x + width + 2, y + 8);
    ctx.stroke();
    ctx.fillStyle = '#d3a36a';
    ctx.fillRect(x - 4, y + 5, width + 8, 7);
    ctx.fillStyle = '#e7bf83';
    ctx.fillRect(x - 4, y + 5, width + 8, 2);
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = 'rgba(87, 58, 38, .7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 14 + i * 22, y + 14);
      ctx.lineTo(x + 14 + i * 22, y + height - 4);
      ctx.stroke();
    }
  }

  drawScrew(ctx) {
    ctx.save();
    ctx.translate(700, 360);
    ctx.rotate(-.35);

    ctx.strokeStyle = 'rgba(54, 43, 33, .72)';
    ctx.lineWidth = 39;
    ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(0, 76); ctx.stroke();
    ctx.strokeStyle = '#a87a4b';
    ctx.lineWidth = 29;
    ctx.beginPath(); ctx.moveTo(0, -75); ctx.lineTo(0, 75); ctx.stroke();

    const frontEdge = [];
    const rearEdge = [];
    for (let y = -72; y <= 72; y += 2) {
      const phase = this.state.screwAngle + (y + 72) * .11;
      frontEdge.push({ x: Math.sin(phase) * 16, y });
      rearEdge.push({ x: Math.sin(phase + Math.PI) * 16, y });
    }

    ctx.beginPath();
    frontEdge.forEach(({ x, y }, index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    for (let i = rearEdge.length - 1; i >= 0; i--) {
      ctx.lineTo(rearEdge[i].x, rearEdge[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(222, 177, 112, .72)';
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#edc98e';
    ctx.beginPath();
    frontEdge.forEach(({ x, y }, index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.strokeStyle = '#7d593a';
    ctx.beginPath();
    rearEdge.forEach(({ x, y }, index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.strokeStyle = '#e8cb9a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -79); ctx.lineTo(0, 79); ctx.stroke();
    ctx.fillStyle = '#63462f';
    ctx.beginPath(); ctx.arc(0, -77, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 77, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawWaterParcels(ctx, colors) {
    if (this.state.waterParcels.length === 0) return;
    ctx.save();
    for (const parcel of this.state.waterParcels) {
      const { x, y } = parcel.position;
      const radius = parcel.radius;
      ctx.fillStyle = (this.state.levelIndex === 2 || this.state.levelIndex === 3)
        && parcel.collectionZoneId === 1
        ? '#d6c486'
        : colors.water;
      ctx.beginPath();
      ctx.moveTo(x, y - radius * 1.4);
      ctx.bezierCurveTo(
        x + radius * 1.4, y - radius * .4,
        x + radius * .9, y + radius,
        x, y + radius
      );
      ctx.bezierCurveTo(
        x - radius * .9, y + radius,
        x - radius * 1.4, y - radius * .4,
        x, y - radius * 1.4
      );
      ctx.fill();
      ctx.strokeStyle = 'rgba(239, 251, 220, .8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x - radius * .3, y - radius * .25, radius * .2, radius * .35, -.25, 0, Math.PI * 2);
      ctx.stroke();
      if (this.state.levelIndex === 2 || this.state.levelIndex === 3) {
        ctx.fillStyle = '#fff0d3';
        ctx.font = '7px "DM Mono", monospace';
        ctx.fillText(parcel.collectionZoneId === 0 ? 'A' : 'B', x + 7, y - 4);
      }
    }
    ctx.restore();
  }

  drawDeliveryEffects(ctx) {
    const now = this.state.elapsedTime;
    for (const effect of this.state.waterDeliveryEffects) {
      const age = now - effect.time;
      if (age < 0 || age > 0.8) continue;
      const progress = age / 0.8;
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = '#c5e8d4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(effect.x, effect.y, 5 + progress * 16, 2 + progress * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let drop = 0; drop < 4; drop += 1) {
        const angle = drop * Math.PI / 2 + Math.PI / 4;
        const distance = 5 + progress * 14;
        ctx.fillStyle = '#d7f0d9';
        ctx.beginPath();
        ctx.arc(effect.x + Math.cos(angle) * distance, effect.y + Math.sin(angle) * distance - progress * 5, 1.5 * (1 - progress * .45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawGear(ctx, x, y, radius, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const r = i % 2 === 0 ? radius : radius * .82;
      const a = i * Math.PI / teeth;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 231, 179, .75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, radius * .57, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = stroke;
    ctx.beginPath(); ctx.arc(0, 0, radius * .2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawPlank(ctx, x, y, width, height, color) {
    ctx.fillStyle = '#654831';
    ctx.fillRect(x, y + 3, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height - 3);
    ctx.fillStyle = '#e0b77a';
    ctx.fillRect(x, y, width, 3);
    ctx.strokeStyle = 'rgba(86, 57, 37, .55)';
    ctx.lineWidth = 1;
    for (let px = x + 34; px < x + width; px += 42) {
      ctx.beginPath(); ctx.moveTo(px, y + 4); ctx.lineTo(px, y + height - 3); ctx.stroke();
    }
    ctx.fillStyle = '#61452f';
    ctx.beginPath(); ctx.arc(x + 12, y + 6, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + width - 12, y + 6, 1.5, 0, Math.PI * 2); ctx.fill();
  }

  drawSecondaryLiftRoute(ctx) {
    ctx.save();
    ctx.strokeStyle = '#654a35';
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(690, 300);
    ctx.lineTo(700, 270);
    if (this.state.levelIndex === 3) {
      ctx.lineTo(716, 258);
      ctx.lineTo(744, 258);
    } else if (this.state.levelIndex === 4) {
      ctx.lineTo(722, 288);
      ctx.lineTo(746, 322);
    } else {
      ctx.lineTo(744, 270);
    }
    ctx.lineTo(744, 278);
    ctx.stroke();
    ctx.strokeStyle = '#d3a66d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(690, 300);
    ctx.lineTo(700, 270);
    if (this.state.levelIndex === 3) {
      ctx.lineTo(716, 258);
      ctx.lineTo(744, 258);
    } else if (this.state.levelIndex === 4) {
      ctx.lineTo(722, 288);
      ctx.lineTo(746, 322);
    } else {
      ctx.lineTo(744, 270);
    }
    ctx.lineTo(744, 278);
    ctx.stroke();
    if (this.state.levelIndex === 3) {
      ctx.save();
      ctx.translate(727, 258);
      ctx.rotate(-0.25);
      ctx.strokeStyle = '#e2bd82';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(12, 5);
      ctx.moveTo(-12, 5);
      ctx.lineTo(12, -5);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#fff0d3';
      ctx.font = '7px "DM Mono", monospace';
      ctx.fillText('STAGE II', 706, 248);
    } else if (this.state.levelIndex === 4) {
      ctx.fillStyle = '#fff0d3';
      ctx.font = '7px "DM Mono", monospace';
      ctx.fillText('TRANSFER TO SCREW II', 690, 313);
    }
    if (this.state.waterParcels.some((parcel) => (
      parcel.routeState === 'east-cistern'
      || parcel.routeState === 'relay-stage'
      || parcel.routeState === 'finale-primary'
      || parcel.routeState.startsWith('secondary-')
    ))) {
      ctx.strokeStyle = '#b7d9c7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(694, 288);
      ctx.lineTo(700, 270);
      if (this.state.levelIndex === 4) {
        ctx.lineTo(722, 288);
        ctx.lineTo(746, 322);
      } else {
        ctx.lineTo(744, 270);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWindBaffle(ctx) {
    ctx.save();
    ctx.fillStyle = '#624831';
    ctx.beginPath();
    ctx.moveTo(638, 276);
    ctx.lineTo(650, 276);
    ctx.lineTo(646, 304);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d5ad76';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 212, .82)';
    ctx.font = '7px "DM Mono", monospace';
    ctx.fillText('WIND BAFFLE', 617, 268);
    ctx.restore();
  }

  drawFinaleSecondaryScrew(ctx) {
    ctx.save();
    ctx.translate(748, 337);
    ctx.fillStyle = '#4d3a2d';
    ctx.fillRect(-10, -38, 20, 72);
    ctx.fillStyle = '#a87a4b';
    ctx.fillRect(-7, -35, 14, 66);
    ctx.strokeStyle = this.state.secondaryPumpActive ? '#d5e2a2' : '#edc98e';
    ctx.lineWidth = 3;
    for (let y = -31; y <= 25; y += 14) {
      const direction = Math.sin(this.state.elapsedTime * 3 + y * .08);
      ctx.beginPath();
      ctx.moveTo(-8, y + direction * 3);
      ctx.lineTo(8, y + 8 - direction * 3);
      ctx.stroke();
    }
    ctx.strokeStyle = '#e8cb9a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(0, 36);
    ctx.stroke();
    ctx.fillStyle = '#63462f';
    ctx.beginPath();
    ctx.arc(0, -40, 4, 0, Math.PI * 2);
    ctx.arc(0, 36, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = this.state.secondaryPumpWarning ? '#ff8b69' : '#fff0d3';
    ctx.font = '7px "DM Mono", monospace';
    ctx.fillText('SCREW II · TIMED', 754, 345);
  }

  drawFinaleTimingGate(ctx, time) {
    const gateAngle = Math.sin(time * 1.4) * .55;
    ctx.save();
    ctx.translate(652, 326);
    ctx.rotate(gateAngle);
    ctx.strokeStyle = '#573f30';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(0, 15);
    ctx.stroke();
    ctx.strokeStyle = this.state.windLull ? '#ff8b69' : '#e2bd82';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 15);
    ctx.lineTo(8, 15);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff0d3';
    ctx.font = '7px "DM Mono", monospace';
    ctx.fillText('SWING GATE', 625, 305);
  }

  drawMirrorSystem(ctx) {
    const { x, y } = MIRROR_PANEL;
    const switchCenterX = MIRROR_SWITCH.x + MIRROR_SWITCH.width / 2;
    const switchCenterY = MIRROR_SWITCH.y + MIRROR_SWITCH.height / 2;
    const degrees = ((Math.round(this.state.mirrorAngle * 180 / Math.PI) % 360) + 360) % 360;
    const angleLabel = `${String(degrees).padStart(3, '0')}°`;

    ctx.save();
    if (this.state.levelIndex === WIND_MIRROR_LEVEL_INDEX) {
      ctx.strokeStyle = `rgba(255, 229, 164, ${0.2 + this.state.mirrorWindAlignment * 0.65})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x + 13, y - 3);
      ctx.lineTo(780, 253);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = '#63462f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + 7);
    ctx.lineTo(x, MIRROR_SWITCH.y);
    ctx.stroke();
    ctx.fillStyle = '#9b7147';
    ctx.fillRect(x - 15, MIRROR_SWITCH.y - 3, 30, 5);

    ctx.translate(x, y);
    ctx.rotate(this.state.mirrorAngle);
    ctx.fillStyle = '#705035';
    ctx.strokeStyle = '#d7ad73';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(-32, -9, 64, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b7c9bd';
    ctx.fillRect(-27, -5, 54, 10);
    ctx.strokeStyle = 'rgba(247, 255, 229, .86)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-20, -3);
    ctx.lineTo(19, -3);
    ctx.stroke();
    ctx.fillStyle = '#654a35';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#513e30';
    ctx.fillRect(MIRROR_SWITCH.x, MIRROR_SWITCH.y, MIRROR_SWITCH.width, MIRROR_SWITCH.height);
    ctx.strokeStyle = '#d0a16a';
    ctx.lineWidth = 2;
    ctx.strokeRect(MIRROR_SWITCH.x + .5, MIRROR_SWITCH.y + .5, MIRROR_SWITCH.width - 1, MIRROR_SWITCH.height - 1);
    ctx.fillStyle = this.state.mirrorAngleStep % 2 === 0 ? '#b88450' : '#e5c181';
    ctx.beginPath();
    ctx.arc(switchCenterX, switchCenterY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(switchCenterX, switchCenterY);
    ctx.rotate(this.state.mirrorAngle);
    ctx.strokeStyle = '#57412f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -6);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fff0d3';
    ctx.font = '8px "DM Mono", monospace';
    ctx.textAlign = 'center';
    const mirrorLabel = this.state.levelIndex === WIND_MIRROR_LEVEL_INDEX
      ? `MIRROR ${angleLabel} · WIND ${Math.round(this.state.mirrorWindAlignment * 100)}%`
      : `MIRROR ${angleLabel}`;
    ctx.fillText(mirrorLabel, x, y - 25);
    ctx.fillStyle = 'rgba(255, 240, 212, .82)';
    ctx.fillText('SWITCH · M', switchCenterX, MIRROR_SWITCH.y + MIRROR_SWITCH.height + 13);
    ctx.restore();
  }

  drawMirrorArray(ctx) {
    ctx.save();
    const mirrorConfigs = this.state.levelIndex === 4 ? FINALE_MIRRORS : ALIGNMENT_MIRRORS;
    mirrorConfigs.forEach((config, index) => {
      const panel = this.state.alignmentMirrors[index];
      const { x, y, switch: switchBounds, targetStep } = config;
      const switchCenterX = switchBounds.x + switchBounds.width / 2;
      const switchCenterY = switchBounds.y + switchBounds.height / 2;
      const degrees = Math.round(panel.angle * 180 / Math.PI);
      const isAligned = panel.angleStep === targetStep && !panel.animating;

      ctx.strokeStyle = `rgba(255, 229, 164, ${isAligned ? 0.88 : 0.25})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(780, 253);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#63462f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y + 9);
      ctx.lineTo(x, switchBounds.y);
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(panel.angle);
      ctx.fillStyle = '#705035';
      ctx.strokeStyle = '#d7ad73';
      ctx.lineWidth = 2;
      ctx.fillRect(-28, -8, 56, 16);
      ctx.strokeRect(-28, -8, 56, 16);
      ctx.fillStyle = '#b7c9bd';
      ctx.fillRect(-23, -4, 46, 8);
      ctx.strokeStyle = 'rgba(247, 255, 229, .86)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-17, -2);
      ctx.lineTo(17, -2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#513e30';
      ctx.fillRect(switchBounds.x, switchBounds.y, switchBounds.width, switchBounds.height);
      ctx.strokeStyle = isAligned ? '#d5e2a2' : '#d0a16a';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        switchBounds.x + .5,
        switchBounds.y + .5,
        switchBounds.width - 1,
        switchBounds.height - 1
      );
      ctx.fillStyle = isAligned ? '#d5e2a2' : '#e5c181';
      ctx.beginPath();
      ctx.arc(switchCenterX, switchCenterY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(switchCenterX, switchCenterY);
      ctx.rotate(panel.angle);
      ctx.strokeStyle = '#57412f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -6);
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.font = '7px "DM Mono", monospace';
      ctx.fillStyle = '#fff0d3';
      ctx.fillText(`M${index + 1} ${String((degrees + 360) % 360).padStart(3, '0')}°`, x, y - 16);
      ctx.fillStyle = 'rgba(255, 240, 212, .86)';
      const key = ['J', 'K', 'L', 'I'][index];
      ctx.fillText(`TARGET ${String(targetStep * 45).padStart(3, '0')}° · ${key}`, switchCenterX, switchBounds.y + switchBounds.height + 11);
    });
    ctx.textAlign = 'left';
    ctx.restore();
  }

  drawVines(ctx, time) {
    ctx.strokeStyle = 'rgba(117, 153, 94, .9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const x = 350 + i * 55;
      ctx.beginPath();
      ctx.moveTo(x, 278);
      ctx.bezierCurveTo(x - 6, 311 + Math.sin(time + i) * 2, x + 12, 326, x + 4, 355);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#a8bb76' : '#829b65';
      ctx.beginPath(); ctx.ellipse(x - 3, 309 + i, 5, 2.5, -.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 5, 330 + i, 5, 2.5, .5, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawGround(ctx, colors) {
    ctx.fillStyle = '#624936';
    ctx.fillRect(126, 435, 708, 47);
    ctx.fillStyle = '#a6794c';
    ctx.fillRect(126, 435, 708, 8);
    ctx.fillStyle = '#c3945b';
    ctx.fillRect(126, 435, 708, 2);
    for (let y = 447; y < 480; y += 13) {
      ctx.fillStyle = y % 2 ? 'rgba(212, 169, 108, .22)' : 'rgba(50, 42, 33, .18)';
      ctx.fillRect(126, y, 708, 1);
      for (let x = 142 + (y % 2) * 27; x < 830; x += 82) {
        ctx.fillStyle = 'rgba(50, 42, 33, .35)';
        ctx.beginPath(); ctx.arc(x, y + 6, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#503e31';
    ctx.fillRect(126, 480, 708, 2);

    this.drawPlank(ctx, 260, 419, 232, 15, '#bd8c53');
    this.drawPlank(ctx, 526, 419, 138, 15, '#bd8c53');
    ctx.fillStyle = 'rgba(228, 204, 157, .2)';
    ctx.fillRect(126, 443, 708, 2);
    ctx.fillStyle = colors.accent;
    ctx.globalAlpha = .22;
    ctx.fillRect(126, 435, 708, 1);
    ctx.globalAlpha = 1;
  }

  drawParticles(ctx, scene, time) {
    const windFactor = scene === 'wind' ? 1.7 : 1 + this.state.windStrength * 0.9;
    for (let i = 0; i < 22; i++) {
      const seed = i * 37.17;
      const x = 139 + ((seed * 7 + time * (11 + i % 5) * windFactor) % 684);
      const y = 196 + ((seed * 3.3 + Math.sin(time * .7 + i) * 13 + i * 11) % 224);
      const size = i % 6 === 0 ? 2 : 1;
      const opacity = .22 + (Math.sin(time * 1.4 + i * 2) + 1) * .16;
      ctx.fillStyle = `rgba(255, 236, 183, ${opacity})`;
      ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
      if ((scene === 'wind' || this.state.windStrength > 0.55) && i % (scene === 'wind' ? 4 : 6) === 0) {
        const driftX = Math.cos(this.state.windDirection) * (5 + this.state.windStrength * 13);
        const driftY = Math.sin(this.state.windDirection) * (5 + this.state.windStrength * 13);
        ctx.strokeStyle = `rgba(255, 236, 205, ${opacity * .6})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x - driftX, y - driftY); ctx.lineTo(x, y); ctx.stroke();
      }
    }
  }

  drawAnnotation(ctx, colors) {
    ctx.font = '8px "DM Mono", monospace';
    ctx.fillStyle = 'rgba(255, 240, 212, .9)';
    ctx.textAlign = 'left';
    ctx.fillText('WIND WHEEL', 733, 205);
    ctx.fillText(
      this.state.levelIndex >= 2 && this.state.levelIndex <= 4
        ? 'CISTERNS A / B'
        : 'UPPER CISTERN',
      675,
      269
    );
    ctx.fillText(this.state.levelIndex === 4 ? 'SCREWS I / II' : 'WATER SCREW', 591, 407);
    if (this.state.levelIndex === 0) {
      ctx.fillText('LOWER BASIN', 711, 450);
      ctx.fillText('CRANK', 256, 410);
    }
    ctx.strokeStyle = `${colors.accent}aa`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(770, 209); ctx.lineTo(780, 227); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(702, 272); ctx.lineTo(710, 278); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(655, 402); ctx.lineTo(687, 382); ctx.stroke();
  }

  drawCrank(ctx, angle) {
    const x = 292;
    const y = 349;
    ctx.strokeStyle = '#533d2c';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 435); ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = '#d0a16a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 2, 426); ctx.lineTo(x - 2, y); ctx.stroke();
    ctx.fillStyle = '#523d2d';
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d0a16a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(242, 207, 151, .8)';
    ctx.lineWidth = 1.5;
    for (let tick = 0; tick < 12; tick++) {
      const tickAngle = tick * Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(tickAngle) * 18, y + Math.sin(tickAngle) * 18);
      ctx.lineTo(x + Math.cos(tickAngle) * 22, y + Math.sin(tickAngle) * 22);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = '#f0cb8e';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -55); ctx.stroke();
    ctx.fillStyle = '#694a31';
    ctx.beginPath(); ctx.arc(0, -55, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d3a66d';
    ctx.beginPath(); ctx.arc(0, -55, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#e2bc82';
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#60462f';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 212, .82)';
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillText('A', 275, 299);
    ctx.fillText('D', 303, 299);
  }

  drawFooter(ctx) {
    ctx.strokeStyle = 'rgba(255, 239, 210, .34)';
    ctx.beginPath(); ctx.moveTo(56, 514); ctx.lineTo(904, 514); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 239, 210, .78)';
    ctx.font = '9px "DM Mono", monospace';
    ctx.textAlign = 'right';
    if (this.state.levelIndex === 0) {
      ctx.fillText(`CISTERN  ${this.state.deliveredWaterParcels}/${this.state.requiredWaterParcels}`, 904, 535);
      ctx.textAlign = 'left';
      ctx.fillText('D / DRAG HANDLE  ·  BUILD MOMENTUM TO LIFT', 56, 535);
      ctx.textAlign = 'center';
      const lessons = [
      'TURN CLOCKWISE WITH D OR DRAG THE HANDLE',
        'STEADY ROTATION POWERS THE SCREW',
        'KEEP TURNING TO LIFT THE WATER PARCEL',
        'DELIVERED — TUTORIAL COMPLETE'
      ];
      ctx.fillStyle = this.state.levelComplete ? '#d3e2aa' : 'rgba(255, 239, 210, .9)';
      ctx.fillText(lessons[this.state.tutorialStep], 480, 500);
    } else if (this.state.requiredWaterParcels > 0) {
      let message;
      if (this.state.levelFailed) {
        message = `TIME EXPIRED — SELECT LEVEL ${this.state.levelIndex + 1} TO RETRY`;
      } else if (this.state.levelIndex === 2) {
        message = this.state.levelComplete
          ? 'ALL PARCELS REACHED THEIR MATCHING CISTERNS'
          : 'A / B PARCELS FOLLOW DIFFERENT ROUTES TO THEIR CISTERNS';
      } else if (this.state.levelIndex === 3) {
        message = this.state.levelComplete
          ? 'MIRRORS ALIGNED — BOTH SCREW STAGES DELIVERED'
          : this.state.mirrorConfigurationComplete
            ? 'MIRRORS ALIGNED — KEEP CRANKING THROUGH THE GUST CYCLE'
            : 'SET MIRRORS TO 045° / 135° / 225° WITH J / K / L';
      } else if (this.state.levelIndex === 4) {
        message = this.state.levelComplete
          ? 'FINAL LIFT COMPLETE — CAMPAIGN VICTORY'
          : this.state.mirrorConfigurationComplete
            ? 'MIRRORS LOCKED — TIME THE SECOND SCREW WINDOW'
            : 'ALIGN FOUR MIRRORS TO 045° / 135° / 225° / 315°';
      } else if (this.state.levelFailed) {
        message = 'TIME EXPIRED — SELECT LEVEL 2 TO RETRY';
      } else if (this.state.levelComplete) {
        message = 'ALL PARCELS DELIVERED — CHALLENGE COMPLETE';
      } else {
        message = 'M / SWITCH  ·  ROTATE MIRROR 45° TO ALIGN THE WIND';
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = this.state.levelFailed ? '#ff9b78' : 'rgba(255, 239, 210, .9)';
      ctx.fillText(message, 480, 500);
      ctx.textAlign = 'left';
      if (this.state.levelIndex === 2) {
        ctx.textAlign = 'left';
        ctx.fillText(
          `A/D OR DRAG  ·  MANAGE MOMENTUM  ·  LOAD +${this.state.mechanicalResistance.toFixed(2)}`,
          56,
          535
        );
        ctx.textAlign = 'right';
        ctx.fillText(
          `A ${this.state.deliveredParcelsByCistern[0]}/${this.state.parcelsPerCistern[0]}  ·  B ${this.state.deliveredParcelsByCistern[1]}/${this.state.parcelsPerCistern[1]}`,
          904,
          535
        );
      } else if (this.state.levelIndex === 3) {
        ctx.textAlign = 'left';
        ctx.fillText(
          `A/D OR DRAG  ·  J/K/L SET MIRRORS  ·  LOAD +${this.state.mechanicalResistance.toFixed(2)}`,
          56,
          535
        );
        ctx.textAlign = 'right';
        ctx.fillText(
          `A ${this.state.deliveredParcelsByCistern[0]}/${this.state.parcelsPerCistern[0]}  ·  B ${this.state.deliveredParcelsByCistern[1]}/${this.state.parcelsPerCistern[1]}  ·  ${Math.ceil(this.state.levelTimeRemaining)}s`,
          904,
          535
        );
      } else if (this.state.levelIndex === 4) {
        ctx.textAlign = 'left';
        ctx.fillText(
          `A/D OR DRAG · J/K/L/I MIRRORS · KEEP BOTH SCREWS TURNING`,
          56,
          535
        );
        ctx.textAlign = 'right';
        ctx.fillText(
          `A ${this.state.deliveredParcelsByCistern[0]}/4 · B ${this.state.deliveredParcelsByCistern[1]}/4 · ${Math.ceil(this.state.levelTimeRemaining)}s`,
          904,
          535
        );
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(
          `A/D OR DRAG  ·  MAINTAIN ROTATION  ·  LOAD +${this.state.mechanicalResistance.toFixed(2)}`,
          56,
          535
        );
        ctx.textAlign = 'right';
        ctx.fillText(
          `CISTERN  ${this.state.deliveredWaterParcels}/${this.state.requiredWaterParcels}  ·  ${Math.ceil(this.state.levelTimeRemaining)}s`,
          904,
          535
        );
      }
    } else {
      ctx.fillText('SELECT A PLATE TO EXPLORE', 904, 535);
      ctx.textAlign = 'left';
      ctx.fillText('A STUDY IN SIMPLE MACHINES', 56, 535);
    }
    this.levels.getLevels().forEach((level, index) => {
      const x = 56 + index * 174;
      const selected = index === this.state.levelIndex;
      ctx.fillStyle = selected ? level.color : 'rgba(255, 239, 210, .34)';
      ctx.fillRect(x, 552, 152, 3);
      ctx.fillStyle = selected ? '#fff0d3' : 'rgba(255, 239, 210, .7)';
      ctx.font = '9px "DM Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`0${index + 1}   ${level.title.toUpperCase()}`, x, 570);
    });
  }

  drawCampaignVictory(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(24, 28, 25, .88)';
    ctx.fillRect(0, 0, 960, 600);
    ctx.strokeStyle = '#d5b67b';
    ctx.lineWidth = 2;
    ctx.strokeRect(176, 142, 608, 316);
    ctx.fillStyle = '#d5e2a2';
    ctx.textAlign = 'center';
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText('ALL FIVE FIELD STUDIES COMPLETE', 480, 194);
    ctx.fillStyle = '#fff0d3';
    ctx.font = 'italic 38px "Playfair Display", Georgia, serif';
    ctx.fillText('The Great Exchange', 480, 254);
    ctx.fillStyle = '#e2bd82';
    ctx.font = '13px "DM Mono", monospace';
    ctx.fillText('CAMPAIGN VICTORY', 480, 292);
    ctx.fillStyle = 'rgba(255, 239, 210, .9)';
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText('EIGHT PARCELS DELIVERED · FOUR MIRRORS ALIGNED', 480, 338);
    ctx.fillText('THE WORKSHOP IS IN BALANCE', 480, 365);
    ctx.fillStyle = 'rgba(255, 239, 210, .72)';
    ctx.font = '9px "DM Mono", monospace';
    ctx.fillText('SELECT ANY STUDY BELOW TO PLAY AGAIN', 480, 414);
    ctx.restore();
  }
}
