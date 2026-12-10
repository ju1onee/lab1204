export class Scene {
  constructor(context) {
    Object.assign(this, context);
  }
  enter() {}
  update() {}
  draw() {}
  mousePressed() {
    return this.dialogue?.advance();
  }
  mouseDragged() {}
  mouseReleased() {}
  keyPressed(event) {
    if (event.code === 'Space' && this.dialogue && !event.target.closest('button,input,textarea,select')) {
      event.preventDefault();
      this.dialogue.advance();
    }
  }
  exit() {}
  go(id, effect, origin) {
    return this.manager.go(id, effect, origin);
  }
}

export class SceneManager {
  constructor(context, transitions, registry) {
    this.context = context;
    this.transitions = transitions;
    this.registry = registry;
    this.scene = null;
  }

  enter(id) {
    this.scene?.exit();
    this.context.ui.replaceChildren();
    const { type, label, chapter, hint, music } = this.registry[id];
    const { state, audio } = this.context;
    state.scene = id;
    this.scene = new type({ ...this.context, manager: this });
    document.querySelector('#scene-label').textContent = label;
    document.querySelector('#control-hint').textContent = hint || '마우스와 스페이스바로 진행';
    document.querySelectorAll('[data-episode]').forEach((item) => {
      const index = Number(item.dataset.episode);
      item.classList.toggle('active', chapter === index);
      item.classList.toggle('done', state.completed[index - 1]);
      if (chapter === index) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    audio.playLoop(music);
    this.scene.enter();
  }

  go(id, effect = 'fade', origin) {
    return this.transitions.run(effect, () => this.enter(id), origin);
  }

  input(method, event) {
    if (!this.transitions.busy) return this.scene?.[method](event);
  }
}
