import { Scene } from '../core/SceneManager.js';
import { button, el } from '../core/dom.js';
import { background, busWindows } from '../art/World.js';

export class FacebookScene extends Scene {
  enter() {
    this.timers = [];
    this.feed = el('div', { class: 'feed-scroll' });
    this.list = el('div');
    this.status = el('div', { class: 'feed-status', role: 'status' });
    this.field = el('textarea', {
      class: 'field',
      'aria-label': '게시글',
      maxlength: '180',
      placeholder: '무슨 생각을 하고 있나요?',
    });
    const suggestions = el('div', { class: 'suggestions' });
    for (const suggestion of this.data.facebook.suggestions) {
      suggestions.append(
        button(suggestion, () => {
          this.field.value = suggestion;
          this.field.focus();
        }),
      );
    }
    this.postButton = button('게시하기', () => this.publish(), 'btn primary');
    this.composer = el(
      'section',
      { class: 'post' },
      this.profile(this.state.name, '친구에게만', this.state.photo),
      this.field,
      suggestions,
      el(
        'div',
        { class: 'row between' },
        el(
          'div',
          { class: 'row' },
          el('img', { class: 'thumb', src: this.state.photo, alt: '첨부할 셀카' }),
          el('small', {}, '셀카 1장 첨부됨'),
        ),
        this.postButton,
      ),
      this.status,
    );
    for (const [name, time, copy] of this.data.facebook.posts)
      this.list.append(this.post(name, time, copy).node);
    this.feed.append(this.composer, this.list);
    this.ui.append(
      el(
        'section',
        { class: 'feed', 'aria-label': '2016년 페이스북' },
        el(
          'header',
          { class: 'feed-header' },
          el('strong', {}, 'facebook'),
          el('span', {}, '뉴스피드 · 2016'),
        ),
        this.feed,
      ),
    );
  }

  profile(name, time, photo) {
    const pic = photo
      ? el('img', { class: 'profile-pic', src: photo, alt: '' })
      : el('span', { class: 'profile-pic', 'aria-hidden': 'true' }, name[0]);
    return el(
      'div',
      { class: 'row' },
      pic,
      el('div', {}, el('strong', {}, name), el('small', { class: 'post-time' }, time)),
    );
  }

  post(name, time, copy, photo) {
    let liked = false;
    let artificial = 0;
    const like = button(
      '♡ 좋아요',
      () => {
        liked = !liked;
        like.setAttribute('aria-pressed', String(liked));
        updateLikes(artificial);
      },
      '',
    );
    const updateLikes = (value) => {
      artificial = value;
      const count = artificial + Number(liked);
      like.textContent = (liked ? '♥' : '♡') + ' 좋아요' + (count ? ' ' + count : '');
    };
    like.setAttribute('aria-pressed', 'false');
    const comments = el('div', { class: 'reaction-list', 'aria-live': 'polite', hidden: '' });
    const feedback = el('div', { class: 'feed-status', role: 'status', hidden: '' });
    const actions = el(
      'div',
      { class: 'post-actions' },
      like,
      button(
        '댓글',
        () => {
          comments.hidden = !comments.hidden;
          if (!comments.children.length) comments.textContent = '아직 댓글이 없어요.';
        },
        '',
      ),
      button(
        '공유',
        () => {
          feedback.hidden = false;
          feedback.textContent = '추억 속 뉴스피드에 공유했어요.';
        },
        '',
      ),
    );
    const node = el('article', { class: 'post' }, this.profile(name, time, photo), el('p', {}, copy));
    if (photo) node.append(el('img', { src: photo, alt: '사용자가 촬영한 셀카' }));
    node.append(actions, comments, feedback);
    return { node, updateLikes, comments };
  }

  later(callback, delay) {
    this.timers.push(setTimeout(callback, delay));
  }

  publish() {
    const copy = this.field.value.trim();
    if (!copy) {
      this.status.textContent = '게시할 글을 입력해 주세요.';
      this.field.focus();
      return;
    }
    this.state.post = copy;
    this.state.completed[2] = true;
    const post = this.post(this.state.name, '방금', copy, this.state.photo);
    post.node.classList.add('post-new');
    const back = button('버스로 돌아가기 →', () => this.go('busReturn', 'phone'), 'btn primary');
    back.disabled = this.data.facebook.reactions.length > 0;
    this.composer.replaceChildren(
      el('div', { class: 'row between' }, el('span', { role: 'status' }, '게시했어요.'), back),
    );
    this.list.prepend(post.node);
    this.feed.scrollTop = 0;
    this.data.facebook.reactions.forEach(([name, message], index) =>
      this.later(
        () => {
          post.updateLikes((index + 1) * 2);
          if (!post.comments.children.length) post.comments.textContent = '';
          post.comments.hidden = false;
          post.comments.append(el('p', {}, el('strong', {}, name + '  '), message));
          if (index === this.data.facebook.reactions.length - 1) back.disabled = false;
        },
        600 + index * 550,
      ),
    );
  }

  draw() {
    const { p } = this;
    background(this, 'bus');
    busWindows(p, p.millis());
    p.noStroke();
    p.fill('#342638a9');
    p.rect(0, 0, p.width, p.height);
  }

  exit() {
    this.timers.forEach(clearTimeout);
  }
}
