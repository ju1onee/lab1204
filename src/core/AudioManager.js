export class AudioManager {
  constructor(files, control) {
    this.files = files;
    this.control = control;
    this.muted = true;
    control.onclick = () => {
      this.muted = !this.muted;
      this.sync();
    };
    this.sync();
  }

  sync() {
    this.control.setAttribute('aria-pressed', String(this.muted));
    this.control.querySelector('span').textContent = this.muted ? '소리 켜기' : '음소거';
    if (this.muted) {
      this.track?.pause();
      this.effect?.pause();
    } else this.track?.play().catch(() => {});
  }

  playLoop(key) {
    if (key === this.current) return;
    this.current = key;
    this.track?.pause();
    this.track = null;
    if (!this.files[key]) return;
    this.track = new Audio();
    this.track.preload = 'none';
    this.track.src = this.files[key];
    this.track.loop = true;
    this.track.volume = 0.36;
    this.sync();
  }

  play(key) {
    if (this.muted || !this.files[key]) return;
    this.effect?.pause();
    this.effect = new Audio(this.files[key]);
    this.effect.volume = 0.55;
    this.effect.play().catch(() => {});
  }
}
