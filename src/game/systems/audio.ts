import { music } from '../data/assets';

export class AudioManager {
  private base = new Audio();
  private effect = new Audio();
  private dramaQuestion?: HTMLAudioElement;
  private dramaVideo?: HTMLVideoElement;
  private dramaMode = false;
  private videoGain = 1;
  private playlist = 0;
  private active = false;
  private enabled = true;
  private volume = .35;
  private ramp = 0;

  constructor() {
    this.base.preload = 'none';
    this.base.addEventListener('ended', () => {
      this.playlist = (this.playlist + 1) % music.length;
      this.base.src = music[this.playlist];
      if (!this.dramaMode) this.play(this.base);
    });
  }

  start() {
    this.active = true;
    if (!this.base.getAttribute('src')) this.base.src = music[this.playlist];
    this.setVolume(this.volume);
    if (!this.dramaMode) this.play(this.base);
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.dramaVideo) this.dramaVideo.muted = !enabled;
    if (!enabled) {
      this.base.pause();
      this.dramaQuestion?.pause();
      this.stopEffect();
    } else if (this.dramaQuestion) {
      this.play(this.dramaQuestion);
    } else if (!this.dramaMode) this.play(this.base);
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (!this.ramp) this.base.volume = volume * .72;
    this.effect.volume = volume;
    if (this.dramaQuestion) this.dramaQuestion.volume = volume;
    if (this.dramaVideo) this.dramaVideo.volume = volume * this.videoGain;
  }

  playDramaQuestion(track: HTMLAudioElement) {
    this.setDramaMode(true);
    this.dramaQuestion = track;
    track.volume = this.volume;
    this.play(track);
  }

  pauseDramaQuestion(track: HTMLAudioElement) {
    track.pause();
    if (this.dramaQuestion === track) this.dramaQuestion = undefined;
  }

  setDramaVideo(video: HTMLVideoElement) {
    this.setDramaMode(true);
    this.dramaVideo = video;
    this.videoGain = 1;
    video.volume = this.volume;
    video.muted = !this.enabled;
  }

  setDramaVideoGain(video: HTMLVideoElement, gain: number) {
    if (this.dramaVideo !== video) return;
    this.videoGain = gain;
    video.volume = this.volume * gain;
  }

  clearDramaVideo(video: HTMLVideoElement) {
    if (this.dramaVideo === video) this.dramaVideo = undefined;
  }

  setDramaMode(active: boolean) {
    if (this.dramaMode === active) return;
    this.dramaMode = active;
    this.stopFade();
    if (active) {
      this.base.pause();
      return;
    }
    this.base.volume = 0;
    this.play(this.base);
    const start = performance.now();
    this.ramp = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / 950);
      this.base.volume = this.volume * .72 * progress;
      if (progress === 1) this.stopFade();
    }, 25);
  }

  playEffect(url: string) {
    this.effect.src = url;
    this.play(this.effect);
  }

  stopEffect() {
    this.effect.pause();
  }

  private stopFade() {
    window.clearInterval(this.ramp);
    this.ramp = 0;
  }

  private play(element: HTMLAudioElement) {
    if (this.active && this.enabled && element.getAttribute('src'))
      void element.play().catch(() => {});
  }
}
