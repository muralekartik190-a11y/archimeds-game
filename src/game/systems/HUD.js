const MAX_CRANK_SPEED = 4.8;

export class HUD {
  constructor(state, statusElement, hudElement, levels) {
    this.state = state;
    this.statusElement = statusElement;
    this.hudElement = hudElement;
    this.levels = levels;
    this.lastStatus = '';
    this.nodes = Object.fromEntries(
      [...(hudElement?.querySelectorAll('[data-hud]') ?? [])]
        .map((node) => [node.dataset.hud, node])
    );
    this.bars = Object.fromEntries(
      [...(hudElement?.querySelectorAll('[data-bar]') ?? [])]
        .map((node) => [node.dataset.bar, node])
    );
  }

  update(_deltaTime, state) {
    if (state.levelIndex === 0) {
      if (state.levelComplete) state.tutorialStep = 3;
      else if (state.waterParcels.length > 0) state.tutorialStep = Math.max(state.tutorialStep, 2);
      else if (Math.abs(state.crankAngularVelocity) > 0.5) state.tutorialStep = Math.max(state.tutorialStep, 1);
    }

    this.updateInstruments(state);
    if (!this.statusElement) return;
    const status = this.getContextualInstruction(state);
    if (status !== this.lastStatus) {
      this.statusElement.textContent = status;
      this.lastStatus = status;
    }
  }

  updateInstruments(state) {
    if (!this.hudElement) return;
    const level = this.levels.getCurrentLevel();
    const crank = Math.abs(state.crankAngularVelocity);
    const pump = Math.abs(state.screwAngularVelocity);
    const delivered = state.deliveredWaterParcels;
    const required = state.requiredWaterParcels;
    const time = state.levelTimeLimit > 0 ? formatTime(state.levelTimeRemaining) : '∞';
    const panelAngles = state.alignmentMirrors.length
      ? state.alignmentMirrors.map((panel, index) => `${String.fromCharCode(65 + index)} ${formatAngle(panel.angle)}`).join('  ·  ')
      : formatAngle(state.mirrorAngle);
    const bearing = ((Math.round(state.windDirection * 180 / Math.PI) % 360) + 360) % 360;
    const windDirection = bearing < 23 || bearing >= 338 ? 'E'
      : bearing < 68 ? 'SE' : bearing < 113 ? 'S' : bearing < 158 ? 'SW'
        : bearing < 203 ? 'W' : bearing < 248 ? 'NW' : bearing < 293 ? 'N' : 'NE';

    this.set('level', `${String(state.levelIndex + 1).padStart(2, '0')} / ${level.title}`);
    this.set('time', time);
    this.set('crank', `${state.crankAngularVelocity.toFixed(2)} <small>rad/s</small>`, true);
    this.set('momentum', crank < 0.25 ? 'IDLE' : crank < 1.25 ? 'BUILDING' : 'STRONG');
    this.set('pump', `${state.screwAngularVelocity.toFixed(2)} <small>rad/s</small>`, true);
    this.set('water', `${delivered} / ${required}`);
    this.set('wind', `${Math.round(state.windStrength * 100)}% · ${windDirection}`);
    this.set('mirrors', panelAngles);
    this.set('gust', state.windLull ? 'GUST LULL' : state.windWarning || state.windGustState.toUpperCase(), false,
      state.windLull || state.windWarning === 'LULL SOON');
    this.set('stall', state.pumpStalled ? 'PUMP STALLED' : state.pumpStallWarning ? 'STALL RISK' : state.screwPumpActive ? 'PUMP RUNNING' : 'PUMP READY', false,
      state.pumpStalled || state.pumpStallWarning);
    this.set('objective', this.getObjective(state));

    this.bar('crank', crank / MAX_CRANK_SPEED);
    this.bar('momentum', crank / MAX_CRANK_SPEED);
    this.bar('pump', pump / MAX_CRANK_SPEED, state.pumpStalled || state.pumpStallWarning);
    this.bar('water', required ? delivered / required : 0);
    this.bar('wind', state.windStrength, state.windLull);
  }

  getObjective(state) {
    if (state.levelFailed) return 'Time expired — choose this study to try again.';
    if (state.levelComplete) return state.campaignVictory ? 'Campaign complete. Every study is mastered.' : 'Objective complete. Water reached the cistern.';
    if (state.pumpStalled) return 'Recover the pump: turn the crank steadily.';
    if (state.windLull) return 'Wind lull: keep turning to carry momentum through.';
    if (state.levelIndex === 0) return ['Turn clockwise with D or drag the handle.', 'Build steady crank momentum.', 'Keep turning while the screw lifts water.', 'Tutorial complete.'][state.tutorialStep];
    if (state.levelIndex === 1) return 'Turn the mirror with M to redirect the wind; deliver 3 parcels.';
    if (state.levelIndex === 2) return `Deliver ${required - delivered} more parcels through the mirror route.`;
    if (state.levelIndex === 3) return state.mirrorConfigurationComplete
      ? `Keep the pump moving; deliver ${required - delivered} more parcels.`
      : 'Align the three mirrors, then deliver 6 parcels.';
    return state.secondaryPumpWarning
      ? `Second lift window: ${state.secondaryPumpWindowRemaining.toFixed(1)}s. Keep both screws turning.`
      : state.mirrorConfigurationComplete
        ? `Deliver ${required - delivered} more parcels; maintain the second screw window.`
        : 'Align four mirrors, keep turning, and deliver 8 parcels.';
  }

  getContextualInstruction(state) {
    if (state.levelFailed) return `Time expired. Select Level ${state.levelIndex + 1} to retry the challenge.`;
    if (state.pumpStalled) return 'Pump stalled. Turn the crank steadily to restore rotation.';
    if (state.pumpStallWarning) return 'Low momentum. Keep turning to prevent a pump stall.';
    if (state.levelComplete) return state.campaignVictory
      ? 'Campaign victory. All five studies are complete.'
      : `Challenge complete. All ${state.requiredWaterParcels} parcels reached the upper cistern.`;
    if (state.levelIndex === 0) return [
      'Tutorial: Turn clockwise with D or drag the handle.',
      'Build momentum: steady rotation powers the screw.',
      'Keep turning: the screw carries water toward the cistern.',
      'Tutorial complete: the water parcel reached the cistern.'
    ][state.tutorialStep];
    if (state.levelIndex === 1) return 'Level 2: Use M or the switch to turn the mirror and redirect wind.';
    if (state.levelIndex === 4) return state.secondaryPumpWarning
      ? 'Finale warning: second screw window closing. Keep the crank turning through the deep lull.'
      : 'Finale: align four mirrors, keep both screws turning, and time the second lift.';
    return '';
  }

  set(key, value, allowMarkup = false, warning = false) {
    const node = this.nodes[key];
    if (!node) return;
    if (allowMarkup) node.innerHTML = value;
    else node.textContent = value;
    node.classList.toggle('is-warning', warning);
  }

  bar(key, value, warning = false) {
    const node = this.bars[key];
    if (!node) return;
    node.style.transform = `scaleX(${Math.max(0, Math.min(1, value))})`;
    node.classList.toggle('is-warning', warning);
  }
}

function formatAngle(radians) {
  return `${Math.round(radians * 180 / Math.PI)}°`;
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, '0')}`;
}
