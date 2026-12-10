import { Scene } from '../core/SceneManager.js';
import { DialogueSystem } from '../core/DialogueSystem.js';
import { button, el } from '../core/dom.js';
import { background, busDoor, busWindows, deskDiary, outfitArt, remote, tinyPhone } from '../art/World.js';
import { DATE, hotspots, propImages } from '../data/settings.js';
import { phoneFrame } from './PhoneScene.js';

const chapters = {
  intro: ['night', '현재 · 새벽', 'past'],
  past: ['morning', '2016.06.18 · 아침'],
  dressing: ['dressing', '2016.06.18 · 아침'],
  dressed: ['dressing', '2016.06.18 · 아침'],
  street: ['street', '2016.06.18 · 낮'],
  message: ['street', '2016.06.18 · 낮'],
  bus: ['bus', '2016.06.18 · 오후'],
  busReturn: ['bus', '2016.06.18 · 오후'],
  living: ['living', '2016.06.18 · 저녁'],
  livingReturn: ['living', '2016.06.18 · 저녁', 'outro'],
  outro: ['night', '현재 · 새벽'],
};

export class StoryScene extends Scene {
  enter() {
    this.id = this.state.scene;
    this.started = performance.now();
    [this.room, this.tag, this.auto] = chapters[this.id];
    this.ui.append(el('span', { class: 'scene-tag' }, this.tag));
    if (this.id === 'message') {
      const phone = phoneFrame('12:31', false);
      this.notification = el(
        'div',
        { class: 'notice', role: 'status' },
        el('strong', {}, '친구 · 방금'),
        el('p', {}, '미안ㅠㅠ 갑자기 일이 생겨서 오늘 못 볼 듯…'),
      );
      phone.append(this.notification);
      this.ui.append(phone);
      this.audio.play('message');
    }
    this.dialogue = new DialogueSystem(this.ui, this.data.dialogues[this.id], this.state.name, () =>
      this.unlock(),
    );
    if (this.id === 'past') {
      const reminder = el(
        'div',
        { class: 'notice reminder', role: 'status', hidden: '' },
        el('strong', {}, DATE),
        el('p', {}, '12:00 · 친구와 써니버거 앞에서 만나기'),
      );
      this.ui.append(reminder);
      this.reminder = reminder;
    }
  }

  unlock() {
    this.unlocked = performance.now();
    if (this.auto) {
      this.autoAt = this.unlocked + 520;
      return;
    }
    const { target, text, next, effect, sound, origin, visible } = hotspots[this.id];
    const [x, y, w, h] = target;
    this.target = button(
      visible ? text : el('span', {}, text),
      () => {
        if (sound) this.audio.play(sound);
        this.go(next, effect, origin || [x + w / 2, y + h / 2]);
      },
      visible ? 'btn primary hotspot-action' : 'hotspot',
    );
    this.target.setAttribute('aria-label', text);
    Object.assign(this.target.style, {
      position: 'absolute',
      left: x + 'px',
      top: y + 'px',
      width: w + 'px',
      height: h + 'px',
    });
    this.ui.append(this.target);
  }

  update(now) {
    this.dialogue.update(now);
    if (this.reminder) this.reminder.hidden = this.dialogue.index < 2;
    if (this.target && now - this.unlocked > 2600) this.target.dataset.hint = 'true';
    if (this.autoAt && now >= this.autoAt) {
      this.autoAt = 0;
      this.go(this.auto, 'blink');
    }
  }

  draw() {
    const { p } = this;
    background(this, this.room);
    if (this.room === 'bus') busWindows(p, this.id === 'busReturn' ? 0 : performance.now() - this.started);
    if (this.room === 'dressing')
      outfitArt(p.drawingContext, this.assets, this.state.character, this.state.outfit, [468, 101, 239, 434]);
    const prop = this.assets.get(propImages[this.id]);
    if (prop) p.drawingContext.drawImage(prop, ...hotspots[this.id].target);
    else if (this.id === 'street' || this.id === 'bus') tinyPhone(p, ...hotspots[this.id].target.slice(0, 2));
    else if (this.id === 'busReturn') busDoor(p);
    else if (this.id === 'outro') deskDiary(p);
    else if (this.id === 'living') remote(p);
  }
}
