const fade = [
  [{ opacity: 0 }, { opacity: 1 }],
  [{ opacity: 1 }, { opacity: 0 }],
];
const lids = (closed) => ({
  opacity: 1,
  clipPath: `polygon(0 0, 100% 0, 100% ${closed}%, 0 ${closed}%, 0 ${100 - closed}%, 100% ${100 - closed}%, 100% 100%, 0 100%)`,
});
const blink = [
  [lids(0), lids(50)],
  [lids(50), lids(0)],
];

export class TransitionManager {
  constructor(layer, stage) {
    this.layer = layer;
    this.stage = stage;
    this.busy = false;
  }

  async run(effect, swap, origin) {
    if (this.busy) return;
    this.busy = true;
    this.layer.classList.add('busy');
    this.stage.inert = true;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 1 : effect === 'blink' ? 620 : 245;
    const frames = effect === 'blink' ? blink : fade;
    const zoom = ['phone', 'tv', 'closet', 'diary'].includes(effect);
    const point = origin ? `${origin[0]}px ${origin[1]}px` : '50% 50%';
    let animation;
    try {
      if (zoom)
        this.stage.animate(
          [
            { scale: 1, transformOrigin: point },
            { scale: 1.16, transformOrigin: point },
          ],
          { duration, easing: 'ease-in' },
        );
      animation = this.layer.animate(frames[0], { duration, fill: 'forwards', easing: 'ease-in-out' });
      await animation.finished;
      swap();
      animation.cancel();
      if (effect === 'diary')
        this.stage.animate([{ clipPath: 'inset(0 48%)' }, { clipPath: 'inset(0)' }], {
          duration: reduced ? 1 : 480,
          easing: 'ease-out',
        });
      animation = this.layer.animate(frames[1], { duration, fill: 'forwards', easing: 'ease-in-out' });
      await animation.finished;
    } finally {
      animation?.cancel();
      this.stage.inert = false;
      this.layer.classList.remove('busy');
      this.busy = false;
    }
  }
}
