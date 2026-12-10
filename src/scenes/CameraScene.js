import { Scene } from '../core/SceneManager.js';
import { button, download, el, png, stagePoint } from '../core/dom.js';
import { background, frameCover, outfitArt } from '../art/World.js';
import { drawSticker, filters, stickerTypes } from '../art/Photo.js';
import { photoBounds, stickerImages } from '../data/settings.js';

const [LEFT, TOP, WIDTH, HEIGHT] = photoBounds;
const stopTracks = (stream) => stream?.getTracks().forEach((track) => track.stop());

export class CameraScene extends Scene {
  enter() {
    this.filter = filters[0];
    this.stickers = [];
    this.buffer = this.p.createGraphics(WIDTH, HEIGHT);
    this.buffer.pixelDensity(1);
    this.frame = el('div', { class: 'camera-preview', 'aria-hidden': 'true' });
    Object.assign(this.frame.style, {
      left: LEFT + 'px',
      top: TOP + 'px',
      width: WIDTH + 'px',
      height: HEIGHT + 'px',
    });
    this.panel = el('section', { class: 'panel camera-choice' });
    this.ui.append(this.frame, this.panel);
    this.panel.append(
      el('h1', {}, '감성 카메라'),
      el('p', {}, '웹캠을 선택하면 브라우저가 카메라 권한을 요청해요. 사진은 이 브라우저에서만 처리돼요.'),
      el(
        'div',
        { class: 'stack' },
        button('웹캠으로 촬영하기', () => this.choose(true), 'btn primary'),
        button('캐릭터로 촬영하기', () => this.choose(false)),
      ),
    );
  }

  choose(webcam) {
    this.panel.className = 'panel camera-tools';
    this.status = el(
      'p',
      { role: 'status' },
      webcam ? '카메라에 연결하는 중 · 캐릭터로도 촬영할 수 있어요.' : '캐릭터 카메라',
    );
    if (webcam) this.startCapture();
    this.renderEditor();
  }

  startCapture() {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.status.textContent = '카메라를 사용할 수 없어 캐릭터 화면을 표시해요.';
      return;
    }
    try {
      const capture = this.p.createCapture(this.p.VIDEO, (stream) => {
        if (this.closed) {
          stopTracks(stream);
          return;
        }
        clearTimeout(this.captureWait);
        this.status.textContent = '웹캠 사용 중';
      });
      this.capture = capture;
      capture.hide();
      capture.elt.muted = true;
      // p5 assigns the stream asynchronously, even if the player has already left.
      const video = capture.elt;
      const source = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'srcObject');
      if (source?.set)
        Object.defineProperty(video, 'srcObject', {
          configurable: true,
          get: () => source.get.call(video),
          set: (stream) => {
            if (this.closed && stream) stopTracks(stream);
            else source.set.call(video, stream);
          },
        });
      this.captureWait = setTimeout(() => {
        this.status.textContent = '카메라에 연결되지 않아 캐릭터로 계속 촬영할 수 있어요.';
      }, 5500);
    } catch {
      this.status.textContent = '카메라를 사용할 수 없어 캐릭터 화면을 표시해요.';
    }
  }

  renderEditor() {
    const filterList = el('div', { class: 'tools' });
    for (const filter of filters) {
      const option = button(filter[1], () => {
        this.filter = filter;
        for (const child of filterList.children) child.setAttribute('aria-pressed', String(child === option));
      });
      option.setAttribute('aria-pressed', String(this.filter === filter));
      filterList.append(option);
    }
    const stickerList = el('div', { class: 'tools' });
    for (const [type, label] of stickerTypes) {
      stickerList.append(
        button(label, () => {
          this.stickers.push({ type, x: WIDTH / 2, y: HEIGHT / 2 - 65, size: 106 });
          this.selectSticker(this.stickers.at(-1));
        }),
      );
    }
    this.range = el('input', { type: 'range', id: 'sticker-size', min: '40', max: '260', value: '106' });
    this.range.oninput = () => {
      if (this.selected) this.selected.size = Number(this.range.value);
    };
    this.removeSticker = button('삭제', () => {
      this.stickers = this.stickers.filter((sticker) => sticker !== this.selected);
      this.selectSticker(this.stickers.at(-1));
    });
    this.panel.replaceChildren(
      el('h1', {}, '감성 카메라'),
      this.status,
      el('label', {}, '필터'),
      filterList,
      el('label', {}, '스티커'),
      stickerList,
      el(
        'div',
        { class: 'row' },
        el('label', { for: 'sticker-size' }, '스티커 크기'),
        this.range,
        this.removeSticker,
      ),
      el('p', {}, '사진 위에서 스티커를 끌어 옮기세요.'),
      button('●  사진 찍기', () => this.takePhoto(), 'btn primary'),
    );
    this.selectSticker(this.selected);
  }

  selectSticker(sticker) {
    this.selected = sticker;
    this.range.disabled = this.removeSticker.disabled = !sticker;
    if (sticker) this.range.value = sticker.size;
  }

  takePhoto() {
    this.renderPhoto();
    this.photo = png(this.buffer.canvas);
    this.flash = performance.now() + 225;
    this.audio.play('shutter');
    this.panel.replaceChildren(
      el('h1', {}, '오늘의 한 장'),
      el('p', {}, '이 사진을 오늘의 추억으로 간직할까요?'),
      el(
        'div',
        { class: 'stack' },
        button('다시 찍기', () => {
          this.photo = '';
          this.renderEditor();
        }),
        button('사진 저장하기', () => download(this.photo, '2016-selfie.png')),
        button('이 사진으로 결정하기 →', () => this.confirmPhoto(), 'btn primary'),
      ),
    );
  }

  confirmPhoto() {
    Object.assign(this.state, {
      photo: this.photo,
      filter: this.filter[1],
      stickers: this.stickers.map((sticker) => stickerTypes.find(([type]) => type === sticker.type)[1]),
    });
    this.state.completed[1] = true;
    this.stopCapture();
    this.go('message', 'phone');
  }

  renderPhoto() {
    const ctx = this.buffer.drawingContext;
    ctx.save();
    ctx.filter = this.filter[2];
    const video = this.capture?.elt;
    if (video?.readyState >= 2 && video.srcObject) frameCover(ctx, video, 0, 0, WIDTH, HEIGHT, true);
    else {
      const sky = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
      sky.addColorStop(0, '#b4a4be');
      sky.addColorStop(1, '#e8ab9c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#f9d7b285';
      ctx.beginPath();
      ctx.arc(493, 113, 66, 0, Math.PI * 2);
      ctx.fill();
      outfitArt(ctx, this.assets, this.state.character, this.state.outfit, [-82, 14, 805, 1368]);
    }
    ctx.restore();
    if (this.filter[3]) {
      ctx.fillStyle = this.filter[3];
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    for (const sticker of this.stickers) {
      const image = this.assets.get(stickerImages[sticker.type]);
      if (!image) {
        drawSticker(ctx, sticker);
        continue;
      }
      const scale = sticker.size / Math.max(image.naturalWidth, image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      ctx.drawImage(image, sticker.x - width / 2, sticker.y - height / 2, width, height);
    }
  }

  draw() {
    const { p } = this;
    background(this, 'street');
    p.noStroke();
    p.fill('#42314dc2');
    p.rect(0, 0, p.width, p.height);
    if (!this.photo) this.renderPhoto();
    const ctx = p.drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(LEFT, TOP, WIDTH, HEIGHT, 12);
    ctx.clip();
    ctx.drawImage(this.buffer.canvas, LEFT, TOP);
    if (this.selected && !this.photo) {
      const { x, y, size } = this.selected;
      ctx.strokeStyle = '#fff4d7';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.strokeRect(LEFT + x - size / 2, TOP + y - size / 2, size, size);
    }
    ctx.restore();
    if (this.flash > performance.now()) {
      p.fill(255, 255, 255, (this.flash - performance.now()) * 0.82);
      p.rect(0, 0, p.width, p.height);
    }
  }

  mousePressed(event) {
    if (!this.range || this.photo) return;
    const [x, y] = stagePoint(event, this.stage).map((coordinate, i) => coordinate - [LEFT, TOP][i]);
    if (x < 0 || y < 0 || x > WIDTH || y > HEIGHT) return;
    const selected = this.stickers.findLast(
      (sticker) => Math.abs(x - sticker.x) <= sticker.size / 2 && Math.abs(y - sticker.y) <= sticker.size / 2,
    );
    this.selectSticker(selected);
    if (!selected) return;
    this.drag = [x - selected.x, y - selected.y];
    this.p.canvas.setPointerCapture(event.pointerId);
  }

  mouseDragged(event) {
    if (!this.drag || !this.selected) return;
    const [x, y] = stagePoint(event, this.stage);
    this.selected.x = this.p.constrain(x - LEFT - this.drag[0], 0, WIDTH);
    this.selected.y = this.p.constrain(y - TOP - this.drag[1], 0, HEIGHT);
  }

  mouseReleased() {
    this.drag = null;
  }

  stopCapture() {
    this.closed = true;
    clearTimeout(this.captureWait);
    if (!this.capture) return;
    stopTracks(this.capture.elt.srcObject);
    this.capture.elt.srcObject = null;
    this.capture.remove();
    this.capture = null;
  }

  exit() {
    this.stopCapture();
    this.buffer.remove();
  }
}
