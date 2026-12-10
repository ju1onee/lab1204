import { el } from './dom.js';

export class DialogueSystem {
  constructor(ui, lines, name, onEnd) {
    this.lines = lines;
    this.name = name;
    this.onEnd = onEnd;
    this.index = 0;
    this.finished = false;
    this.box = el('button', { class: 'vn', type: 'button' });
    this.speaker = el('span', { class: 'vn-name' });
    this.copy = el('span');
    this.next = el('span', { class: 'vn-next', 'aria-hidden': 'true' }, '▼');
    this.box.append(this.speaker, this.copy, this.next);
    this.box.onclick = () => this.advance();
    ui.append(this.box);
    this.show();
  }

  show() {
    const [speaker, line] = this.lines[this.index];
    this.speaker.textContent = speaker || this.name;
    this.copy.textContent = '';
    this.next.hidden = true;
    this.chars = Array.from(line.replaceAll('{name}', this.name));
    this.start = performance.now();
    this.visible = 0;
  }

  update(now) {
    if (this.finished) return;
    const count = Math.min(this.chars.length, Math.floor((now - this.start) / 29));
    if (count > this.visible) this.reveal(count);
  }

  reveal(count) {
    this.visible = count;
    this.copy.textContent = this.chars.slice(0, count).join('');
    this.next.hidden = count < this.chars.length;
  }

  advance() {
    if (this.finished) return;
    if (this.visible < this.chars.length) {
      this.reveal(this.chars.length);
      return;
    }
    if (++this.index < this.lines.length) {
      this.show();
      return;
    }
    this.finished = true;
    this.box.setAttribute('aria-disabled', 'true');
    this.box.tabIndex = -1;
    this.next.hidden = true;
    this.onEnd?.();
  }
}
