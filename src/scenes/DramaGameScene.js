import { Scene } from '../core/SceneManager.js';
import { button, el } from '../core/dom.js';
import { background } from '../art/World.js';

export function normalizeAnswer(answer) {
  return answer
    .normalize('NFKC')
    .toLocaleLowerCase('ko')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export class DramaGameScene extends Scene {
  enter() {
    this.questions = this.data.drama;
    this.index = 0;
    this.correct = 0;
    this.panel = el('section', { class: 'panel tv' });
    this.ui.append(this.panel);
    this.panel.append(
      el(
        'div',
        { class: 'tv-result' },
        el('h1', {}, '태양의 후예 · 대사 맞히기'),
        el('p', {}, '빈칸에 어울리는 말을 입력하세요.'),
        el('p', {}, '5문제 · 문항당 15초 · 정답당 20점'),
        button('퀴즈 시작하기', () => this.showQuestion(), 'btn primary'),
      ),
    );
  }

  showQuestion() {
    this.question = this.questions[this.index];
    this.reviewUntil = 0;
    this.composing = false;
    this.time = el('span');
    this.progress = el('progress', {
      max: this.question.seconds,
      value: this.question.seconds,
      'aria-label': '남은 시간',
    });
    const shot = el('div', { class: 'tv-shot' }, el('p', {}, this.question.situation));
    const image = this.assets.get(this.question.image);
    if (image) shot.style.backgroundImage = `url("${image.src}")`;
    this.input = el('input', {
      class: 'field',
      type: 'text',
      placeholder: '빈칸에 들어갈 말',
      'aria-label': '답안',
      maxlength: '40',
      autocomplete: 'off',
    });
    this.submit = el('button', { class: 'btn primary', type: 'submit' }, '제출 ↵');
    const form = el('form', { class: 'row' }, this.input, this.submit);
    this.input.addEventListener('compositionstart', () => {
      this.composing = true;
    });
    this.input.addEventListener('compositionend', () => {
      this.composing = false;
    });
    this.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (this.composing || event.isComposing || event.keyCode === 229))
        event.preventDefault();
    });
    form.onsubmit = (event) => {
      event.preventDefault();
      if (!this.composing) this.grade(false);
    };
    this.feedback = el('div', { class: 'tv-feedback', role: 'status' });
    this.tally = el('span');
    this.showTally();
    this.panel.replaceChildren(
      el('div', { class: 'row between' }, el('h1', {}, '태양의 후예 · 대사 맞히기'), this.tally),
      shot,
      el('p', { class: 'quote' }, this.question.line),
      el('div', { class: 'row between' }, el('span', {}, '남은 시간'), this.time),
      this.progress,
      form,
      this.feedback,
    );
    this.deadline = performance.now() + this.question.seconds * 1000;
    this.update(performance.now());
    this.input.focus();
  }

  showTally() {
    this.tally.textContent = `${this.question.number} / ${this.questions.length}문제 · ${this.correct * 20}점`;
  }

  grade(timedOut) {
    if (!this.deadline) return;
    timedOut ||= performance.now() >= this.deadline;
    this.deadline = 0;
    const guess = normalizeAnswer(this.input.value);
    const correct = !timedOut && this.question.answers.some((answer) => guess === normalizeAnswer(answer));
    if (correct) this.correct++;
    this.showTally();
    this.audio.play(correct ? 'correct' : 'wrong');
    this.input.disabled = this.submit.disabled = true;
    this.feedback.textContent = correct
      ? '정답! +20점'
      : (timedOut ? '시간 초과' : '오답') + ' · 정답은 ' + this.question.answers[0];
    this.reviewUntil = performance.now() + 2250;
  }

  update(now) {
    if (this.deadline) {
      const left = Math.max(0, (this.deadline - now) / 1000);
      this.progress.value = left;
      this.time.textContent = Math.ceil(left) + '초';
      if (left === 0) this.grade(true);
    }
    if (this.reviewUntil && now >= this.reviewUntil) {
      this.reviewUntil = 0;
      if (++this.index < this.questions.length) this.showQuestion();
      else this.result();
    }
  }

  result() {
    const score = this.correct * 20;
    Object.assign(this.state, { dramaScore: score, dramaCorrect: this.correct });
    this.state.completed[3] = true;
    const result =
      score >= 80
        ? '2016년 드라마 본방사수의 달인!'
        : score >= 40
          ? '그 시절 드라마 좀 보셨군요!'
          : '다시 정주행해야겠는데요?';
    this.panel.replaceChildren(
      el(
        'div',
        { class: 'tv-result' },
        el('h1', {}, '오늘의 본방 사수'),
        el('strong', {}, score + '점'),
        el('span', {}, `${this.questions.length}문제 중 ${this.correct}문제 정답`),
        el('p', {}, result),
        button('거실로 돌아가기 →', () => this.go('livingReturn', 'tv'), 'btn primary'),
      ),
    );
  }

  draw() {
    const { p } = this;
    background(this, 'living');
    p.noStroke();
    p.fill('#2b20339d');
    p.rect(0, 0, p.width, p.height);
  }
}
