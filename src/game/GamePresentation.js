export class GamePresentation {
  constructor(root, state, levels, audio) {
    this.root = root;
    this.state = state;
    this.levels = levels;
    this.audio = audio;
    this.screen = 'menu';
    this.seenResult = '';
    this.levelList = root.querySelector('#overlay-level-list');
    this.muteButton = document.querySelector('#mute-button');
    this.volumeControl = document.querySelector('#volume-control');
    this.pauseButton = document.querySelector('#pause-button');
    this.buildLevelList();
    this.bindActions();
    this.syncAudioControls();
    this.show('menu');
    state.paused = true;
  }

  buildLevelList() {
    this.levelList.replaceChildren();
    this.levels.getLevels().forEach((level, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'overlay-level-button';
      button.innerHTML = `<span class="level-number">0${index + 1}</span><span><strong>${level.title}</strong><small>${level.subtitle}</small></span><span class="overlay-lock" aria-hidden="true"></span>`;
      button.addEventListener('click', () => {
        if (!this.levels.isUnlocked(index)) return;
        this.audio.enable();
        if (this.levels.select(index)) this.begin();
      });
      this.levelList.append(button);
    });
    this.refreshLevelList();
  }

  refreshLevelList() {
    [...this.levelList.children].forEach((button, index) => {
      const unlocked = this.levels.isUnlocked(index);
      button.disabled = !unlocked;
      button.classList.toggle('is-locked', !unlocked);
      button.classList.toggle('is-current', index === this.state.levelIndex);
      button.querySelector('.overlay-lock').textContent = unlocked ? '↗' : '▣';
      button.setAttribute('aria-label', unlocked
        ? `Play level ${index + 1}: ${this.levels.getLevels()[index].title}`
        : `Locked level ${index + 1}: ${this.levels.getLevels()[index].title}`);
    });
  }

  bindActions() {
    this.root.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (!action) return;
      this.audio.enable();
      if (action === 'play') this.startSelected();
      else if (action === 'levels') { this.refreshLevelList(); this.show('levels'); }
      else if (action === 'instructions') this.show('instructions');
      else if (action === 'menu') this.show('menu');
      else if (action === 'resume') this.begin();
      else if (action === 'retry') {
        this.levels.retryCurrentLevel();
        this.seenResult = '';
        this.begin();
      } else if (action === 'continue') this.continueCampaign();
      else if (action === 'reset') this.resetProgress();
    });

    this.pauseButton.addEventListener('click', () => {
      this.audio.enable();
      if (this.screen === 'pause') this.begin();
      else this.show('pause');
    });
    this.muteButton.addEventListener('click', () => {
      this.audio.enable();
      this.audio.setMuted(!this.audio.muted);
      this.syncAudioControls();
    });
    this.volumeControl.value = String(Math.round(this.audio.volume * 100));
    this.volumeControl.addEventListener('input', () => this.audio.setVolume(Number(this.volumeControl.value) / 100));
  }

  begin() {
    this.state.paused = false;
    this.seenResult = '';
    this.show(null);
  }

  startSelected() {
    if (this.state.levelFailed || this.state.levelComplete) {
      this.levels.retryCurrentLevel();
    }
    this.begin();
  }

  continueCampaign() {
    const next = this.levels.getNextUnlockedIndex();
    if (next < 0) {
      this.show('victory');
      return;
    }
    if (!this.levels.select(next)) return;
    this.refreshLevelList();
    this.begin();
  }

  resetProgress() {
    if (!window.confirm('Reset campaign progress? This will relock Levels 2–5.')) return;
    this.levels.resetProgress();
    this.seenResult = '';
    this.refreshLevelList();
    this.show('menu');
  }

  handlePauseToggle() {
    if (this.screen === 'pause') this.begin();
    else if (this.screen === null) this.show('pause');
    else if (this.screen === 'menu' || this.screen === 'instructions' || this.screen === 'levels') this.startSelected();
  }

  update() {
    if (this.screen !== null) return;
    if (this.state.levelFailed && this.seenResult !== 'failed') {
      this.seenResult = 'failed';
      this.audio.playFailure();
      this.show('failed');
    } else if (this.state.levelComplete && this.seenResult !== 'complete') {
      if (this.levels.recordValidatedCompletion()) {
        this.seenResult = 'complete';
        this.refreshLevelList();
        this.show(this.state.campaignVictory ? 'victory' : 'complete');
      }
    }
  }

  show(screen) {
    this.screen = screen;
    this.state.paused = screen !== null;
    this.root.hidden = screen === null;
    this.root.querySelectorAll('[data-screen]').forEach((panel) => {
      panel.hidden = panel.dataset.screen !== screen;
    });
    if (screen === null) {
      this.pauseButton.focus();
    } else {
      const activePanel = [...this.root.querySelectorAll('[data-screen]')]
        .find((panel) => panel.dataset.screen === screen);
      activePanel?.querySelector('button:not(:disabled)')?.focus();
    }
    if (screen === 'complete') {
      const next = this.levels.getNextUnlockedIndex();
      this.root.querySelector('[data-result-title]').textContent = `${this.levels.getCurrentLevel().title} complete`;
      this.root.querySelector('[data-result-copy]').textContent = next >= 0
        ? `Study ${next + 1} is now unlocked. Continue when you are ready.`
        : 'Every parcel reached its destination.';
      const continueButton = this.root.querySelector('[data-action="continue"]');
      continueButton.textContent = next >= 0 ? `Continue to Level ${next + 1}` : 'Campaign complete';
    }
    this.pauseButton.textContent = screen === 'pause' ? '▶ Resume' : 'Ⅱ Pause';
    this.pauseButton.setAttribute('aria-label', screen === 'pause' ? 'Resume game' : 'Pause game');
  }

  syncAudioControls() {
    this.muteButton.textContent = this.audio.muted ? '♫ Muted' : '♫ Sound';
    this.muteButton.setAttribute('aria-pressed', String(this.audio.muted));
  }
}
