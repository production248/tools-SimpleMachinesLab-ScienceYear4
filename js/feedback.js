(function (root) {
  'use strict';

  const effects = {
    lever: [['lever-load', 'celebrate-load'], ['lever-board', 'celebrate-beam'], ['lever-pivot', 'celebrate-pivot']],
    pulley: [['pulley-load', 'celebrate-load'], ['pulley-target-line', 'celebrate-target']],
    gears: [['gears-driver', 'celebrate-gear'], ['gears-driven', 'celebrate-gear'], ['gears-arrows', 'celebrate-direction']],
    incline: [['incline-platform', 'celebrate-platform'], ['incline-rest-visual', 'celebrate-rest']]
  };

  class Feedback {
    constructor() {
      this.enabled = true;
      this.context = null;
      this.playCount = 0;
      this.completed = new Set();
      this.messages = new Map();
      this.active = 'lever';
      this.card = null;
      this.effectTimer = null;
      this.effectScene = null;
      this.effectVersion = 0;
      this.positionFrame = null;
      this.placement = null;
      this.voices = new Set();
      this.resumePending = null;
      this.notice = null;
      this.exitTimer = null;
      this.hideDeadline = null;
      this.noticeVersion = 0;
      this.pendingSuccess = null;
      document.addEventListener('pointerdown', event => {
        if (event.button === 0) this.prepare();
      }, { capture: true });
      document.addEventListener('keydown', event => {
        if (!event.repeat) this.prepare();
        if (event.key === 'Escape' && (this.notice || this.pendingSuccess)) this.dismiss();
      }, { capture: true });
      for (const type of ['scroll', 'resize']) {
        root.addEventListener(type, () => this.refresh(), { passive: true });
        root.visualViewport?.addEventListener(type, () => this.refresh(), { passive: true });
      }
    }

    prepare() {
      if (!this.enabled) return;
      try {
        const Audio = root.AudioContext || root.webkitAudioContext;
        if (!Audio) return;
        if (!this.context) {
          this.context = new Audio({ latencyHint: 'interactive' });
          // Warm up the existing renderer during the gesture, with digital silence.
          const silent = this.context.createBufferSource();
          silent.buffer = this.context.createBuffer(1, 128, this.context.sampleRate);
          silent.connect(this.context.destination);
          silent.onended = () => silent.disconnect();
          silent.start();
        }
        if (this.context.state === 'suspended' && !this.resumePending) {
          this.resumePending = this.context.resume().catch(() => {}).finally(() => {
            this.resumePending = null;
          });
        }
      } catch { /* Visual feedback remains available without audio. */ }
    }

    sound() {
      // Initialization/unlocking happens in the earlier gesture, never at success.
      if (!this.enabled || !this.context || this.context.state !== 'running') return;
      const context = this.context, now = context.currentTime;
      [523.25, 659.25, 783.99].forEach((frequency, index) => {
        const oscillator = context.createOscillator(), gain = context.createGain();
        const start = now + index * .075;
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(.075, start + .012);
        gain.gain.exponentialRampToValueAtTime(.001, start + .22);
        oscillator.connect(gain);
        gain.connect(context.destination);
        this.voices.add(oscillator);
        oscillator.onended = () => {
          this.voices.delete(oscillator);
          oscillator.disconnect();
          gain.disconnect();
        };
        oscillator.start(start);
        oscillator.stop(start + .24);
      });
      this.playCount++;
    }

    stopSound() {
      // stop() also cancels notes scheduled to start later in the short chord.
      for (const oscillator of this.voices) {
        try { oscillator.stop(); } catch { /* Already ended. */ }
      }
      this.voices.clear();
    }

    setSound(enabled) {
      this.enabled = enabled;
      if (enabled) this.prepare();
      else this.stopSound();
    }

    createCard() {
      if (this.card) return;
      this.card = document.createElement('div');
      this.card.className = 'discovery';
      this.card.id = 'discovery-card';
      this.card.setAttribute('role', 'status');
      this.card.setAttribute('aria-live', 'polite');
      this.card.setAttribute('aria-atomic', 'true');
      this.card.hidden = true;
      this.card.innerHTML = '<span class="discovery-check" aria-hidden="true">✓</span><div class="discovery-copy"><strong data-i18n="discoveryTitle"></strong><span class="discovery-message"></span></div><button class="discovery-close" type="button" data-i18n-aria="closeFeedback">×</button>';
      this.card.querySelector('.discovery-close').addEventListener('click', () => this.dismiss());
      document.body.append(this.card);
    }

    select(id) {
      this.cancelEmphasis();
      this.createCard();
      this.hideNotice(true);
      this.active = id;
    }

    showNotice(id, kind, titleKey, messageKey) {
      if (id !== this.active) return;
      this.createCard();
      clearTimeout(this.exitTimer);
      ++this.noticeVersion;
      this.pendingSuccess = null;
      this.hideDeadline = null;
      this.notice = { id, kind, titleKey, messageKey };
      if (!this.card.contains(document.activeElement)) this.returnFocus = document.activeElement;
      this.card.dataset.state = kind;
      this.card.querySelector('.discovery-check').textContent = kind === 'warning' ? '!' : '✓';
      this.card.querySelector('strong').dataset.i18n = titleKey;
      this.card.querySelector('.discovery-message').dataset.i18n = messageKey;
      LabContent.apply(this.card);
      this.card.hidden = false;
      this.card.classList.remove('is-leaving', 'reveal');
      this.placement = null;
      this.positionCard();
      void this.card.offsetWidth;
      this.card.classList.add('reveal');
    }

    warning(id) {
      // Only the start of a real press calls this; no completion or audio cue.
      this.showNotice(id, 'warning', 'warningTitle', 'warningAdvice');
    }

    clearWarning(id) {
      if (this.notice?.id === id && this.notice.kind === 'warning') this.hideNotice();
    }

    dismiss() {
      const restoreFocus = this.card?.contains(document.activeElement);
      this.hideNotice(true);
      if (restoreFocus && this.returnFocus?.isConnected) this.returnFocus.focus({ preventScroll: true });
    }

    hideNotice(immediate = false) {
      clearTimeout(this.exitTimer);
      this.exitTimer = null;
      this.hideDeadline = null;
      const version = ++this.noticeVersion;
      this.pendingSuccess = null;
      this.notice = null;
      if (!this.card) return;
      this.card.classList.remove('reveal');
      if (immediate) {
        this.card.hidden = true;
        this.card.classList.remove('is-leaving');
        this.card.getAnimations().forEach(animation => animation.cancel());
        delete this.card.dataset.placed;
        this.placement = null;
      } else if (!this.card.hidden) {
        this.card.classList.add('is-leaving');
        this.hideDeadline = performance.now() + 200;
        this.exitTimer = setTimeout(() => {
          if (version !== this.noticeVersion) return;
          this.card.hidden = true;
          this.card.classList.remove('is-leaving');
          this.placement = null;
          this.exitTimer = null;
          this.hideDeadline = null;
        }, 200);
      }
    }

    success(id, key) {
      if (id !== this.active || this.completed.has(id)) return;
      this.completed.add(id);
      this.messages.set(id, key);
      this.hideNotice(true);
      const pending = { id, key, version: this.noticeVersion, settled: id !== 'incline', readyAt: null };
      this.pendingSuccess = pending;
      // Experiments call this after rendering the real completed movement.
      // Audio and highlights start immediately; decorative glows do not delay the card.
      this.sound();
      this.emphasize(id);
      if (id === 'incline') {
        const settling = document.getElementById('incline-rest-visual').getAnimations().filter(animation => animation.animationName === 'crate-settle');
        Promise.allSettled(settling.map(animation => animation.finished)).then(() => {
          if (this.pendingSuccess !== pending || pending.version !== this.noticeVersion || id !== this.active) return;
          pending.settled = true;
          this.finishPending();
        });
      }
      this.finishPending();
    }

    finishPending() {
      const pending = this.pendingSuccess;
      if (!pending) return;
      const { id, key } = pending, state = LabExperiments[id].state;
      const valid = {
        lever: () => state.angle >= 9 && LabPhysics.lever(state.pivot, state.effort, state.angle).lifts,
        pulley: () => state.pull >= state.segments - .00001,
        gears: () => Math.abs(state.angle) >= 360 - .001,
        incline: () => state.distance >= state.length - .00001
      }[id]();
      if (!valid) { this.pendingSuccess = null; return; }
      if (!pending.settled || LabScene.isDragging(document.getElementById('panel-' + id)) || (id === 'gears' && state.target !== null)) {
        pending.readyAt = null;
        return;
      }
      const now = performance.now();
      if (pending.readyAt === null) pending.readyAt = now;
      if (now - pending.readyAt < 300) return;
      this.showNotice(id, 'success', 'discoveryTitle', key);
    }

    emphasize(id) {
      this.cancelEmphasis();
      this.effectScene = document.getElementById(id + '-scene');
      this.effectScene.classList.add('is-celebrating');
      for (const [target, className] of effects[id]) {
        document.getElementById(target).classList.add(className);
      }
      // Keep the original visual effects' lifetime independent of card timing.
      const animations = this.effectScene.getAnimations({ subtree: true });
      const version = this.effectVersion;
      if (!animations.length) {
        // Reduced motion keeps a brief static highlight; it does not delay the card.
        this.effectTimer = setTimeout(() => this.cancelEmphasis(), 1500);
        return Promise.resolve();
      }
      return Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
        if (version === this.effectVersion) this.cancelEmphasis();
      });
    }

    cancelEmphasis() {
      ++this.effectVersion;
      clearTimeout(this.effectTimer);
      this.effectTimer = null;
      this.effectScene?.classList.remove('is-celebrating');
      this.effectScene = null;
      for (const entries of Object.values(effects)) for (const [target, className] of entries) {
        document.getElementById(target)?.classList.remove(className);
      }
    }

    reset(id) {
      this.completed.delete(id);
      this.messages.delete(id);
      if (id === this.active) {
        this.cancelEmphasis();
        this.stopSound();
        if (this.positionFrame !== null) cancelAnimationFrame(this.positionFrame);
        this.positionFrame = null;
        this.hideNotice(true);
      }
    }

    refresh() {
      this.finishPending();
      const now = performance.now();
      if (this.hideDeadline !== null && now >= this.hideDeadline) {
        clearTimeout(this.exitTimer);
        this.exitTimer = this.hideDeadline = null;
        this.card.hidden = true;
        this.card.classList.remove('is-leaving');
        this.placement = null;
      }
      if (!this.card || this.card.hidden || this.positionFrame !== null) return;
      this.positionFrame = requestAnimationFrame(() => {
        this.positionFrame = null;
        this.positionCard();
      });
    }

    positionCard() {
      if (!this.card || this.card.hidden) return;
      const viewport = root.visualViewport;
      const bounds = {
        left: (viewport?.offsetLeft || 0) + 12,
        top: (viewport?.offsetTop || 0) + 12,
        right: (viewport?.offsetLeft || 0) + (viewport?.width || innerWidth) - 12,
        bottom: (viewport?.offsetTop || 0) + (viewport?.height || innerHeight) - 12
      };
      const panel = document.getElementById('panel-' + this.active);
      const scene = panel.querySelector('.scene').getBoundingClientRect();
      const width = Math.min(440, bounds.right - bounds.left);
      this.card.style.width = width + 'px';
      this.card.style.maxHeight = (bounds.bottom - bounds.top) + 'px';
      this.card.style.setProperty('--notice-available-height', (bounds.bottom - bounds.top) + 'px');
      const height = this.card.offsetHeight;
      const areas = [];
      const add = (rect, priority, padding = 6) => {
        if (!rect.width && !rect.height) return;
        const area = { left: rect.left - padding, right: rect.right + padding, top: rect.top - padding, bottom: rect.bottom + padding, priority };
        if (area.right > bounds.left && area.left < bounds.right && area.bottom > bounds.top && area.top < bounds.bottom) areas.push(area);
      };
      const nodes = (selector, priority) => document.querySelectorAll(selector).forEach(node => {
        if (!node.closest('.discovery') && node.getClientRects().length) add(node.getBoundingClientRect(), priority);
      });
      // Interface controls are protected separately from scientific results.
      nodes('.topbar,.mode-tabs,button,input', 1000);
      nodes('#panel-' + this.active + ' .instruction,#panel-' + this.active + ' .activity-heading,.force-comparison', 3);
      const critical = {
        lever: '#lever-load,#lever-board,#lever-pivot,#lever-force-arrow',
        pulley: '#pulley-load,#pulley-target-line,#pulley-fixed-wheel,#pulley-moving',
        gears: '#gears-big-arrow,#gears-small-arrow',
        incline: '#incline-box,#incline-platform > path:first-child'
      };
      nodes(critical[this.active], 100);
      nodes('#gears-driver,#gears-driven,#pulley-rope,#incline-ramp,.scene-label', 1);
      // Preserve the actual meshing and ramp/platform contact regions, rather
      // than treating every empty pixel inside the SVG as a machine part.
      const svgArea = (x, y, w, h) => {
        const matrix = panel.querySelector('.scene').getScreenCTM();
        const a = new DOMPoint(x, y).matrixTransform(matrix), b = new DOMPoint(x + w, y + h).matrixTransform(matrix);
        add({ left: a.x, right: b.x, top: a.y, bottom: b.y, width: b.x - a.x, height: b.y - a.y }, 100);
      };
      if (this.active === 'gears') svgArea(410, 205, 35, 90);
      if (this.active === 'incline') svgArea(630, 215, 60, 50);
      const signature = [width, height, bounds.left, bounds.top, bounds.right, bounds.bottom, ...areas.flatMap(area => [area.left, area.top, area.right, area.bottom])].join(':');
      if (this.placement?.signature === signature) return;
      const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const clampX = x => Math.max(bounds.left, Math.min(bounds.right - width, x));
      const clampY = y => Math.max(bounds.top, Math.min(bounds.bottom - height, y));
      const preferredX = clampX((bounds.left + bounds.right - width) / 2);
      const preferredY = clampY(bounds.top + (bounds.bottom - bounds.top) * .4 - height / 2);
      const xs = [...new Set([preferredX, clampX(scene.left + (scene.width - width) / 2), clampX(scene.left + 10), clampX(scene.right - width - 10), bounds.left, bounds.right - width,
        ...areas.filter(a => a.priority >= 100).flatMap(a => [clampX(a.right + 8), clampX(a.left - width - 8)])])];
      const ys = [...new Set([preferredY, bounds.top, clampY(scene.top + 8), bounds.bottom - height,
        ...areas.flatMap(a => [clampY(a.bottom + 8), clampY(a.top - height - 8)])])];
      let best = null, bestScore = Infinity;
      for (const y of ys) for (const x of xs) {
        const rect = { left: x, right: x + width, top: y, bottom: y + height };
        const hits = areas.filter(area => overlaps(rect, area));
        const covered = hits.reduce((sum, area) => sum + (Math.min(rect.right, area.right) - Math.max(rect.left, area.left)) * (Math.min(rect.bottom, area.bottom) - Math.max(rect.top, area.top)) * area.priority, 0);
        const score = (hits.some(area => area.priority === 1000) ? 1e12 : 0) + (hits.some(area => area.priority === 100) ? 1e9 : 0) + covered + Math.abs(y - preferredY) * 10 + Math.abs(x - preferredX) * 6;
        if (score < bestScore) { bestScore = score; best = { x, y, safe: !hits.some(area => area.priority >= 100) }; }
      }
      this.card.style.left = best.x + 'px';
      this.card.style.top = best.y + 'px';
      this.card.dataset.placed = 'true';
      this.card.dataset.safe = String(best.safe);
      this.placement = { ...best, signature };
    }
  }

  root.LabFeedback = new Feedback();
})(globalThis);
