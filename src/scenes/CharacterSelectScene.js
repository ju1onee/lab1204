import { Scene } from '../core/SceneManager.js';
import { button, el } from '../core/dom.js';
import { background, outfitArt } from '../art/World.js';

export class CharacterSelectScene extends Scene {
  enter() {
    this.selected = this.state.character;
    const name = el('input', {
      class: 'field',
      id: 'player-name',
      placeholder: '이름을 입력해 주세요',
      maxlength: '14',
      required: '',
    });
    const choices = el('div', { class: 'row', role: 'group', 'aria-label': '캐릭터 선택' });
    for (const [value, label] of [
      ['female', '여성'],
      ['male', '남성'],
    ]) {
      const choice = button(label, () => {
        this.selected = value;
        Array.from(choices.children).forEach((node) =>
          node.setAttribute('aria-pressed', String(node === choice)),
        );
      });
      choice.setAttribute('aria-pressed', String(value === this.selected));
      choices.append(choice);
    }
    const form = el(
      'form',
      {},
      el('label', { for: 'player-name' }, '이름'),
      name,
      el('strong', {}, '캐릭터'),
      choices,
      el('button', { class: 'btn primary', type: 'submit' }, '게임 시작 →'),
    );
    form.onsubmit = (event) => {
      event.preventDefault();
      const player = name.value.trim();
      if (!player) {
        name.setCustomValidity('이름을 입력해 주세요.');
        name.reportValidity();
        return;
      }
      this.state.name = player;
      this.state.character = this.selected;
      this.go('intro');
    };
    name.oninput = () => name.setCustomValidity('');
    this.ui.append(el('section', { class: 'panel character' }, el('h1', {}, '지금의 나'), form));
  }

  draw() {
    background(this, 'dressing');
    const { p } = this;
    p.noStroke();
    p.fill('#fce1cc');
    p.ellipse(378, 640, 352, 47);
    outfitArt(p.drawingContext, this.assets, this.selected, {}, [201, 62, 353, 580]);
  }
}
