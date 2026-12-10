import { Scene } from '../core/SceneManager.js';
import { DialogueSystem } from '../core/DialogueSystem.js';
import { button, download, el, png } from '../core/dom.js';
import { paintDiary } from '../art/Diary.js';

function decode(src) {
  const image = new Image();
  image.src = src;
  return image.decode().then(
    () => image,
    () => null,
  );
}

export class DiaryScene extends Scene {
  enter() {
    this.page = this.p.createGraphics(1160, 600);
    this.page.pixelDensity(1);
    this.ready = false;
    paintDiary(this.page.drawingContext, this.state);
    Promise.all([decode(this.state.outfitImage), decode(this.state.photo)]).then(([outfit, selfie]) => {
      if (this.closed) return;
      paintDiary(this.page.drawingContext, this.state, outfit, selfie);
      this.ready = true;
      if (this.save) this.save.disabled = false;
    });
    const ending = el('div', { class: 'diary-vn' });
    this.ui.append(ending);
    this.dialogue = new DialogueSystem(ending, this.data.dialogues.diary, this.state.name, () => {
      ending.remove();
      this.showEnding();
    });
  }

  showEnding() {
    this.save = button(
      '추억 저장하기',
      () => download(png(this.page.canvas), '2016-diary.png'),
      'btn primary',
    );
    this.save.disabled = !this.ready;
    this.restart = button('처음부터 다시 플레이하기', () => this.confirmRestart());
    this.actions = el(
      'div',
      { class: 'diary-actions' },
      el('p', {}, '당신의 2016년은 어떤 모습이었나요?'),
      el('div', { class: 'row' }, this.save, this.restart),
    );
    this.ui.append(this.actions);
  }

  confirmRestart() {
    const cancel = button('취소', () => overlay.close());
    const restart = button(
      '다시 플레이',
      () => {
        overlay.close();
        this.state.reset();
        this.go('start');
      },
      'btn primary',
    );
    const overlay = el(
      'dialog',
      { class: 'diary-restart', 'aria-labelledby': 'restart-title' },
      el(
        'section',
        { class: 'panel' },
        el('h2', { id: 'restart-title' }, '처음부터 다시 할까요?'),
        el('p', {}, '이번 플레이 기록이 초기화돼요.'),
        el('div', { class: 'row' }, cancel, restart),
      ),
    );
    overlay.addEventListener('close', () => {
      overlay.remove();
      this.actions.inert = false;
      this.restart.focus();
    });
    overlay.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') overlay.close();
      if (event.key === 'Tab') {
        event.preventDefault();
        (document.activeElement === cancel ? restart : cancel).focus();
      }
    });
    this.actions.inert = true;
    this.ui.append(overlay);
    overlay.show();
    cancel.focus();
  }

  update(now) {
    this.dialogue.update(now);
  }
  draw() {
    const { p } = this;
    p.background('#654557');
    p.drawingContext.drawImage(this.page.canvas, 60, 20, 1160, 600);
  }
  exit() {
    this.closed = true;
    this.page.remove();
  }
}
