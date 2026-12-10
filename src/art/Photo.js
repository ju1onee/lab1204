export const filters = [
  ['normal', '기본', 'none'],
  ['rose', '분홍빛', 'sepia(.14) saturate(.84) contrast(.94)', '#e674a12f'],
  ['analog', '아날로그', 'sepia(.31) saturate(.64) contrast(.84)', '#e2af7034'],
  ['teal', '청록빛', 'saturate(.78) contrast(.94)', '#31baa335'],
  ['soft', '뽀얀 느낌', 'brightness(1.15) contrast(.84)', '#fff3e42b'],
  ['mono', '흑백', 'grayscale(1) contrast(.94)'],
];
export const stickerTypes = [
  ['dog', '강아지'],
  ['cat', '고양이 귀'],
  ['heart', '하트'],
  ['star', '별'],
  ['flowers', '꽃 왕관'],
  ['blush', '볼터치'],
];

function ellipse(ctx, x, y, width, height, color, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, rotation, 0, Math.PI * 2);
  ctx.fill();
}
function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

export function drawSticker(ctx, { type, x, y, size }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  if (type === 'dog') {
    for (const sign of [-1, 1]) ellipse(ctx, sign * 31, -20, 15, 27, '#a86962', sign * -0.38);
    ellipse(ctx, 0, 17, 14, 9, '#674150');
    ellipse(ctx, 0, 13, 5, 2, '#f2b1a6');
  }
  if (type === 'cat') {
    for (const sign of [-1, 1]) {
      polygon(
        ctx,
        [
          [sign * 11, 9],
          [sign * 36, -36],
          [sign * 51, 11],
        ],
        '#705267',
      );
      polygon(
        ctx,
        [
          [sign * 23, 6],
          [sign * 36, -22],
          [sign * 42, 7],
        ],
        '#e9adb1',
      );
    }
  }
  if (type === 'heart') {
    ctx.fillStyle = '#e68197';
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.bezierCurveTo(-70, -5, -42, -60, 0, -28);
    ctx.bezierCurveTo(42, -60, 70, -5, 0, 36);
    ctx.fill();
  }
  if (type === 'star') {
    polygon(
      ctx,
      Array.from({ length: 10 }, (_, i) => {
        const angle = (i * Math.PI) / 5 - Math.PI / 2;
        const radius = i % 2 ? 20 : 44;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius];
      }),
      '#f8ce86',
    );
  }
  if (type === 'flowers') {
    for (const x of [-33, 0, 33]) {
      const y = x ? 7 : -12;
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        ellipse(ctx, x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8, 8, x ? '#f2adc0' : '#ffe8c1');
      }
      ellipse(ctx, x, y, 5, 5, '#e5a46d');
    }
  }
  if (type === 'blush') {
    ellipse(ctx, -28, 0, 20, 8, '#e77e9ebd', -0.14);
    ellipse(ctx, 28, 0, 20, 8, '#e77e9ebd', 0.14);
    for (const x of [-34, -24, 24, 34]) ellipse(ctx, x, 0, 1.6, 4, '#f5c0c5', 0.2);
  }
  ctx.restore();
}
