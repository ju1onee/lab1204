import { Scene } from '../core/SceneManager.js';
import { button, el } from '../core/dom.js';
import { background, busWindows } from '../art/World.js';

export function phoneFrame(time, showClock = true) {
  const phone = el(
    'section',
    { class: 'phone', 'aria-label': '스마트폰' },
    el(
      'div',
      { class: 'phone-status' },
      el('span', {}, '▮▮▮ LTE'),
      el('span', {}, time),
      el('span', {}, '84% ▰'),
    ),
  );
  if (showClock)
    phone.append(
      el('div', { class: 'phone-time' }, time),
      el('p', { class: 'phone-copy' }, '오늘도 기억하고 싶은 하루'),
    );
  return phone;
}

export class PhoneScene extends Scene {
  enter() {
    this.social = this.state.scene === 'phoneSocial';
    const frame = phoneFrame(this.social ? '16:48' : '12:18');
    const apps = el('div', { class: 'apps' });
    for (const [icon, label, target] of [
      ['◎', '카메라', 'camera'],
      ['f', '페이스북', 'facebook'],
      ['✉', '메시지', null],
    ]) {
      const app = button(el('b', { 'aria-hidden': 'true' }, icon), () => this.go(target, 'phone'), 'app');
      app.append(el('span', {}, label));
      app.disabled = target !== (this.social ? 'facebook' : 'camera');
      apps.append(app);
    }
    frame.append(apps);
    this.ui.append(frame);
  }

  draw() {
    const { p } = this;
    background(this, this.social ? 'bus' : 'street');
    if (this.social) busWindows(p, p.millis());
    p.noStroke();
    p.fill('#33243a77');
    p.rect(0, 0, 1280, 720);
    p.fill('#d6a08f');
    p.stroke('#a7727e');
    p.strokeWeight(4);
    p.beginShape();
    p.vertex(773, 720);
    p.bezierVertex(731, 640, 720, 556, 761, 523);
    p.vertex(800, 496);
    p.bezierVertex(851, 465, 851, 534, 855, 564);
    p.bezierVertex(899, 597, 898, 651, 960, 720);
    p.endShape(p.CLOSE);
  }
}
