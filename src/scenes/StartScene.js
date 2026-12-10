import { Scene } from '../core/SceneManager.js';
import { button, el } from '../core/dom.js';
import { background } from '../art/World.js';

export class StartScene extends Scene {
  enter() {
    const start = button('시작하기', () => this.go('character'), 'btn primary cover-start');
    start.append(el('span', { 'aria-hidden': 'true' }, '→'));
    this.ui.append(
      el(
        'div',
        { class: 'cover-copy' },
        el('span', { class: 'cover-date' }, 'JUNE 18, 2016'),
        el('h1', {}, '2016', el('br'), el('em', {}, 'Time Slip')),
        el('p', {}, '잊고 있던 그 시절로, 단 하루의 여행.'),
        start,
        el('div', { class: 'cover-controls' }, '클릭 또는 ', el('kbd', {}, 'Space'), '로 시작'),
      ),
    );
  }
  draw() {
    background(this, 'cover');
    const ctx = this.p.drawingContext;
    const gradient = ctx.createLinearGradient(0, 0, 725, 0);
    gradient.addColorStop(0, '#f5d4c796');
    gradient.addColorStop(1, '#f5d4c700');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 725, 720);
  }
  keyPressed(event) {
    if (event.code === 'Space' && !event.target.closest('button')) {
      event.preventDefault();
      this.go('character');
    }
  }
}
