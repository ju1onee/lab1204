import { frameCover } from './World.js';
import { DATE } from '../data/settings.js';

function box(ctx, x, y, width, height, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
}

function print(
  ctx,
  text,
  x,
  y,
  size = 17,
  weight = 400,
  color = '#664d4a',
  family = '"Malgun Gothic", sans-serif',
) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function wrap(ctx, text, x, y, width, leading, maxLines, size = 16) {
  const rows = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const char of paragraph) {
      ctx.font = `400 ${size}px "Malgun Gothic", sans-serif`;
      if (line && ctx.measureText(line + char).width > width) {
        rows.push(line.trimEnd());
        line = '';
      }
      line += char;
    }
    rows.push(line.trimEnd());
  }
  rows.slice(0, maxLines).forEach((row, i) => {
    const shown = i === maxLines - 1 && rows.length > maxLines ? row.slice(0, -1) + '…' : row;
    print(ctx, shown, x, y + i * leading, size);
  });
}

function photo(ctx, image, label, x, y, width, height, angle, fit = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = '#78554a4a';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 4;
  box(ctx, 0, 0, width, height, '#fffaf0');
  ctx.shadowColor = 'transparent';
  box(ctx, 9, 9, width - 18, height - 36, '#ebc9bc');
  if (image) {
    if (fit) {
      const scale = (height - 36) / image.height;
      const displayWidth = image.width * scale;
      ctx.drawImage(image, (width - displayWidth) / 2, 9, displayWidth, height - 36);
    } else frameCover(ctx, image, 9, 9, width - 18, height - 36);
  }
  print(ctx, label, 12, height - 9, 13, 700);
  ctx.globalAlpha = 0.77;
  box(ctx, width * 0.26, -8, width * 0.49, 19, '#e3a69e');
  for (let i = width * 0.28; i < width * 0.73; i += 8) box(ctx, i, -8, 2, 19, '#f3cbc1');
  ctx.restore();
}

function section(ctx, title, x, y) {
  print(ctx, title, x, y, 22, 700, '#994f5b', 'Georgia, "Batang", serif');
}

export function paintDiary(ctx, state, outfit, selfie) {
  const paper = ctx.createLinearGradient(0, 0, 1160, 0);
  for (const [stop, color] of [
    [0, '#f5e4c7'],
    [0.47, '#fff1d7'],
    [0.5, '#dbc3a4'],
    [0.525, '#fae7ca'],
    [1, '#f8e6cc'],
  ])
    paper.addColorStop(stop, color);
  box(ctx, 0, 0, 1160, 600, '#9a6972');
  box(ctx, 12, 8, 1136, 579, '#c38f8d');
  box(ctx, 20, 12, 1120, 569, paper);
  for (let y = 26; y < 578; y += 5) {
    for (let x = 23 + (y % 7); x < 1135; x += 9) box(ctx, x, y, 1, 1, '#ac826b25');
  }
  for (let y = 154; y < 570; y += 27) {
    box(ctx, 46, y, 506, 1, '#bb9b8d3d');
    box(ctx, 607, y, 506, 1, '#bb9b8d3d');
  }
  for (let y = 73; y < 573; y += 45) {
    box(ctx, 572, y, 16, 4, '#867074');
    box(ctx, 573, y, 14, 1, '#f3d2b1');
  }
  const title = state.name + '의 2016년';
  const titleFont = '"Gungsuh", "Batang", Georgia, serif';
  ctx.font = `700 43px ${titleFont}`;
  const titleSize = Math.min(43, Math.floor((43 * 484) / ctx.measureText(title).width));
  print(ctx, title, 64, 74, titleSize, 700, '#894955', titleFont);
  print(ctx, '잊고 있던 그 시절의 하루', 65, 106, 18, 700);
  print(ctx, DATE, 900, 71, 17, 700);
  print(ctx, '✧    ✴    ✧', 897, 105, 24, 400, '#b97079');
  section(ctx, '아침  /  옷장 열기', 62, 152);
  photo(ctx, outfit, '오늘의 코디', 65, 174, 132, 153, -0.045, true);
  print(ctx, '2016 패피 지수  ' + state.fashionScore + '점', 218, 206, 18, 700, '#a05665');
  wrap(
    ctx,
    Object.values(state.outfit)
      .map((item) => item.name)
      .join(' · '),
    218,
    231,
    314,
    25,
    4,
  );

  section(ctx, '낮  /  셀카 한 장', 62, 367);
  photo(ctx, selfie, '친구를 기다리며', 67, 391, 177, 153, 0.027);
  print(ctx, '친구를 기다리며 남긴 사진', 263, 420, 16, 700);
  print(ctx, '필터 · ' + state.filter, 263, 447);
  wrap(ctx, '스티커 · ' + (state.stickers.join(', ') || '없음'), 263, 474, 260, 23, 3);

  section(ctx, '오후  /  감성글 쓰기', 624, 151);
  box(ctx, 622, 164, 482, 184, '#fff9ef');
  box(ctx, 622, 164, 482, 29, '#53698e');
  print(ctx, 'facebook  ·  ' + state.name, 636, 184, 15, 700, '#fff4e4');
  if (selfie) frameCover(ctx, selfie, 645, 210, 128, 117);
  wrap(ctx, state.post.replace(/\s+/g, ' '), 788, 224, 294, 13, 9, 13);

  section(ctx, '저녁  /  본방 사수', 624, 390);
  print(ctx, '태양의 후예 · 대사 맞히기', 628, 424, 17, 700);
  print(ctx, state.dramaScore + '점', 630, 479, 40, 700, '#9b5965', 'Georgia, "Batang", serif');
  print(ctx, '정답 ' + state.dramaCorrect + ' / 5', 751, 475, 18, 700);
  print(ctx, '✦      ♡', 969, 520, 31, 400, '#ba7981');
}
