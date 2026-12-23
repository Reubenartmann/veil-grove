import * as THREE from 'three';

export class CharacterAnimator {
  constructor(rootRig, clips = {}) {
    this.root = rootRig;
    this.mixer = new THREE.AnimationMixer(rootRig);
    this.actions = {};
    this.currentName = null;
    this.current = null;

    this.comboStep = 0;
    this.comboTimer = 0;
    this.bufferedAttack = false;
    this.hitstop = 0;

    this.comboMeta = {
      attack1: { cancelAt: 0.58, active: [0.22, 0.52], next: 'attack2', hitstop: 0.045 },
      attack2: { cancelAt: 0.60, active: [0.24, 0.54], next: 'attack3', hitstop: 0.05 },
      attack3: { cancelAt: 0.78, active: [0.32, 0.62], next: null,      hitstop: 0.09 },
    };

    for (const [name, clip] of Object.entries(clips)) {
      this.registerClip(name, clip);
    }

    this.mixer.addEventListener('finished', (e) => {
      if (this.current && e.action === this.current && this.isAttacking()) {
        if (this.bufferedAttack && this.comboMeta[this.currentName]?.next) {
          this.bufferedAttack = false;
          this.playAttack(this.comboMeta[this.currentName].next);
        } else {
          this.comboTimer = 0.28;
          this.currentName = null;
          this.current = null;
        }
      }
    });
  }

  registerClip(name, clip) {
    const action = this.mixer.clipAction(clip);
    const isOneShot = name === 'jump' || name.startsWith('attack');
    action.setLoop(isOneShot ? THREE.LoopOnce : THREE.LoopRepeat, isOneShot ? 1 : Infinity);
    action.clampWhenFinished = isOneShot;
    this.actions[name] = action;
  }

  isAttacking() {
    return Boolean(this.currentName && this.currentName.startsWith('attack'));
  }

  triggerHitstop(seconds) {
    this.hitstop = Math.max(this.hitstop, seconds);
  }

  requestAttack() {
    if (this.isAttacking()) {
      const meta = this.comboMeta[this.currentName];
      if (meta?.next && this.getProgress() >= 0.35) {
        this.bufferedAttack = true;
      }
      return false;
    }
    const next =
      this.comboTimer > 0 && this.comboStep === 1 ? 'attack2' :
      this.comboTimer > 0 && this.comboStep === 2 ? 'attack3' :
      'attack1';
    this.playAttack(next);
    return true;
  }

  playAttack(name) {
    this.comboStep = Number(name.slice(-1));
    this.comboTimer = 0;
    this.bufferedAttack = false;
    this.transitionTo(name, 0.06, true);
  }

  getProgress() {
    if (!this.current) return 0;
    const dur = this.current.getClip().duration || 1;
    return this.current.time / dur;
  }

  isHitboxActive() {
    if (!this.isAttacking()) return false;
    const [start, end] = this.comboMeta[this.currentName].active;
    const p = this.getProgress();
    return p >= start && p <= end;
  }

  transitionTo(name, fade = 0.14, forceRestart = false) {
    const next = this.actions[name];
    if (!next) return;
    if (this.currentName === name && !forceRestart) return;

    if (forceRestart) next.reset();
    next.enabled = true;
    next.setEffectiveWeight(1);
    if (this.current && this.current !== next) {
      next.crossFadeFrom(this.current, fade, true);
    } else {
      next.fadeIn(fade);
    }
    next.play();
    this.current = next;
    this.currentName = name;
  }

  update(dt, { speed = 0, grounded = true, climbing = false } = {}) {
    if (this.comboTimer > 0) this.comboTimer = Math.max(0, this.comboTimer - dt);

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      this.mixer.update(dt * 0.08);
      return;
    }

    if (this.isAttacking()) {
      const meta = this.comboMeta[this.currentName];
      const progress = this.getProgress();
      if (this.bufferedAttack && meta?.next && progress >= meta.cancelAt) {
        this.playAttack(meta.next);
      } else if (progress >= meta.cancelAt + 0.12 && (speed > 0.25 || !grounded)) {
        this.comboStep = 0;
        this.bufferedAttack = false;
        this.transitionTo(grounded ? 'run' : 'jump', 0.12);
      }
    } else if (climbing) {
      this.transitionTo('climb', 0.10);
      if (this.current) this.current.timeScale = Math.max(0.1, speed);
    } else if (!grounded) {
      this.transitionTo('jump', 0.06);
    } else if (speed > 0.2) {
      this.transitionTo('run', 0.14);
      if (this.current) this.current.timeScale = THREE.MathUtils.clamp(speed / 4.2, 0.75, 1.45);
    } else {
      this.transitionTo('idle', 0.18);
    }

    this.mixer.update(dt);
  }
}