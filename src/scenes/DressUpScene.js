import { Scene } from '../core/SceneManager.js';
import { button, el, png, stagePoint } from '../core/dom.js';
import { background, outfitArt } from '../art/World.js';
import { fitting, outfitCombos, outfitLabels, recommendations } from '../data/settings.js';

export class DressUpScene extends Scene {
  enter() {
    this.outfit = { ...this.state.outfit };
    this.group = 'top';
    this.cards = el('div', { class: 'item-grid' });
    this.tabs = el('div', { class: 'tabs', 'aria-label': '의상 카테고리' });
    this.worn = el('div', { class: 'worn', 'aria-label': '착용한 아이템' });
    this.score = el('span', { class: 'score', 'aria-live': 'polite' });
    this.complete = button('선택 완료 →', () => this.finish(), 'btn primary');
    this.note = el('p', { class: 'dress-note' });
    for (const [group, label] of Object.entries(outfitLabels)) {
      const tab = button(label, () => {
        this.group = group;
        this.render();
      });
      tab.dataset.group = group;
      this.tabs.append(tab);
    }
    this.ui.append(
      el(
        'section',
        { class: 'panel dress' },
        el('h1', {}, '2016년의 옷장'),
        this.tabs,
        this.cards,
        this.note,
        this.worn,
        el(
          'div',
          { class: 'row between' },
          this.score,
          el(
            'div',
            { class: 'row' },
            button('초기화', () => {
              this.outfit = {};
              this.render();
            }),
            this.complete,
          ),
        ),
      ),
    );
    this.render();
  }

  fashionScore() {
    const selected = Object.values(this.outfit);
    let score = selected.reduce((total, item) => total + item.score, 0);
    for (const [first, second, bonus] of outfitCombos) {
      if (selected.some((item) => item.id === first) && selected.some((item) => item.id === second))
        score += bonus;
    }
    return Math.min(100, score);
  }

  render() {
    for (const tab of this.tabs.children)
      tab.setAttribute('aria-pressed', String(tab.dataset.group === this.group));
    const recommended = recommendations[this.state.character];
    const items = this.data.clothes[this.group].toSorted(
      (a, b) => Number(recommended.includes(b.id)) - Number(recommended.includes(a.id)),
    );
    this.cards.replaceChildren(...items.map((item) => this.card(item, recommended.includes(item.id))));
    this.worn.replaceChildren(
      ...Object.entries(this.outfit).map(([group, item]) => {
        const remove = button(
          item.name + ' ×',
          () => {
            delete this.outfit[group];
            this.render();
          },
          '',
        );
        remove.setAttribute('aria-label', item.name + ' 벗기기');
        return remove;
      }),
    );
    this.complete.disabled = !this.outfit.top || !this.outfit.bottom;
    this.note.textContent = this.complete.disabled
      ? '아이템을 클릭하거나 끌어 놓으세요. 상의와 하의가 필요해요.'
      : '착용한 아이템을 눌러 벗길 수 있어요.';
    this.score.textContent = '2016 패피 지수  ' + this.fashionScore() + '점';
  }

  card(item, recommended) {
    const group = this.group;
    const card = button(
      el('img', { src: item.thumb || item.image, alt: '', draggable: 'false' }),
      (event) => {
        if (event.detail === 0) this.equip(group, item);
      },
      'item-card',
    );
    card.append(item.name + (recommended ? ' ✦' : ''));
    card.setAttribute('aria-pressed', String(this.outfit[group]?.id === item.id));
    card.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      const [x, y] = stagePoint(event, this.stage);
      this.drag = { pointer: event.pointerId, group, item, x, y, startX: x, startY: y, moved: false };
      card.setPointerCapture(event.pointerId);
    });
    return card;
  }

  mouseDragged(event) {
    if (!this.drag || this.drag.pointer !== event.pointerId) return;
    const [x, y] = stagePoint(event, this.stage);
    Object.assign(this.drag, { x, y });
    this.drag.moved ||= Math.hypot(x - this.drag.startX, y - this.drag.startY) > 9;
  }

  mouseReleased(event) {
    if (!this.drag || this.drag.pointer !== event.pointerId) return;
    this.mouseDragged(event);
    const { group, item, x, y, moved } = this.drag;
    this.drag = null;
    if (event.type === 'pointercancel') return;
    const [left, top, width, height] = fitting.drop[group];
    if (!moved || (x >= left && x <= left + width && y >= top && y <= top + height)) this.equip(group, item);
  }

  equip(group, item) {
    this.outfit[group] = item;
    this.render();
    if (document.activeElement === document.body)
      this.cards.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }

  finish() {
    if (this.complete.disabled) return;
    const art = this.p.createGraphics(376, 592);
    art.pixelDensity(1);
    outfitArt(art.drawingContext, this.assets, this.state.character, this.outfit, [0, 0, 376, 592]);
    Object.assign(this.state, {
      outfit: { ...this.outfit },
      outfitImage: png(art.canvas),
      fashionScore: this.fashionScore(),
    });
    art.remove();
    this.state.completed[0] = true;
    this.go('dressed');
  }

  draw() {
    const { p } = this;
    background(this, 'dressing');
    p.push();
    p.noStroke();
    p.fill('#35223664');
    p.rect(0, 0, 1280, 720);
    p.fill('#f9dfc6');
    p.rect(64, 53, 480, 616, 97);
    p.noFill();
    p.stroke(this.drag?.moved ? '#a5546f' : '#daaa98');
    p.strokeWeight(3);
    p.rect(78, 66, 452, 587, 83);
    p.noStroke();
    p.fill('#dfb9ab');
    p.ellipse(299, 649, 280, 27);
    outfitArt(p.drawingContext, this.assets, this.state.character, this.outfit, fitting.avatar);
    if (this.drag?.moved) {
      const [x, y, w, h] = fitting.drop[this.drag.group];
      p.fill('#c66f9229');
      p.rect(x, y, w, h, 19);
      if (!this.ghost?.isConnected) {
        this.stage.classList.add('dragging');
        this.ghost = el('img', {
          class: 'drag-ghost',
          alt: '',
          src: this.drag.item.thumb || this.drag.item.image,
        });
        this.ui.append(this.ghost);
      }
      this.ghost.style.transform = `translate(${this.drag.x - 52}px,${this.drag.y - 41}px)`;
    } else if (this.ghost?.isConnected) {
      this.stage.classList.remove('dragging');
      this.ghost.remove();
    }
    p.pop();
  }

  exit() {
    this.stage.classList.remove('dragging');
  }
}
