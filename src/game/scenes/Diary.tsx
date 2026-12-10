import { useEffect, useRef } from 'react';
import { Background, download } from '../components/common';
import { asset } from '../data/assets';
import { fitted, outfitLayers, type Outfit } from '../data/clothes';
import { layout, WORLD_HEIGHT, WORLD_WIDTH, type Rect } from '../data/layout';
import { dramaVerdict, questions, type Gender } from '../data/story';

export type DiaryRecord = {
  name: string;
  gender: Gender;
  outfit: Outfit;
  photo: string;
  filter: string;
  post: string;
  answers: string[];
};

const diaryDate = '2016년 12월 18일 일요일';
const story = [
  '오랜만에 민지를 만날 수 있을 줄 알았는데…',
  '그 녀석이 약속을 취소해버렸다..',
  '하지만 괜찮아!',
  '스노우 필터로 사진도 찍고, 페이스북에 올리기도 하고.. 좋아하던 드라마도 봤으니까!',
  '충분히 의미있는 하루였어.',
  '그때는 몰랐지만 이런 평범한 하루도 추억이 되는구나.',
];
const title = (record: DiaryRecord) => record.name + '의 2016년';
const score = (record: DiaryRecord) => '드라마 ' + record.answers.length + '/' + questions.length + '점';

export function Diary({ record }: { record: DiaryRecord }) {
  const display = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    void renderDiary(record).then((rendered) => {
      const canvas = display.current;
      if (!cancelled && rendered && canvas) canvas.getContext('2d')?.drawImage(rendered, 0, 0);
    });
    return () => { cancelled = true; };
  }, [record]);

  return (
    <>
      <Background art="diary" />
      <canvas
        ref={display}
        className="diary-art"
        width={WORLD_WIDTH}
        height={WORLD_HEIGHT}
        role="img"
        aria-label="셀카 오른쪽 아래에 붙인 오늘의 옷"
      />
      <section className="sr-only" aria-label="다이어리 왼쪽 페이지">
        <h2>{title(record)}</h2>
        <time dateTime="2016-12-18">{diaryDate}</time>
        {story.map((line) => <p key={line}>{line}</p>)}
        <h3>페이스북에 남긴 말</h3>
        <p>{record.post}</p>
        <h3>{score(record)}</h3>
        <p>{dramaVerdict(record.answers.length)}</p>
      </section>
    </>
  );
}

async function imageOf(src: string) {
  if (!src) return null;
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function wrap(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const rows: string[] = [];
  let line = '';
  for (const word of value.trim().split(/\s+/)) {
    const combined = line ? line + ' ' + word : word;
    if (ctx.measureText(combined).width <= width) {
      line = combined;
      continue;
    }
    if (line) rows.push(line);
    line = '';
    for (const glyph of Array.from(word)) {
      if (line && ctx.measureText(line + glyph).width > width) {
        rows.push(line);
        line = '';
      }
      line += glyph;
    }
  }
  if (line) rows.push(line);
  return rows;
}

function writePage(ctx: CanvasRenderingContext2D, record: DiaryRecord) {
  const [left, top, width, height] = layout.diaryLeft;
  const inset = 12;
  const contentWidth = width - inset * 2;
  const inkLayer = document.createElement('canvas');
  const resolution = 2;
  inkLayer.width = width * resolution;
  inkLayer.height = height * resolution;
  const ink = inkLayer.getContext('2d');
  if (!ink) return;
  ink.scale(resolution, resolution);
  const sections = [
    [{ text: title(record), size: 22, bold: true }, { text: diaryDate, size: 12 }],
    story.map((text) => ({ text, size: 14 })),
    [{ text: '페이스북에 남긴 말', size: 13, bold: true }, { text: record.post, size: 13 }],
    [{ text: score(record), size: 13, bold: true }, { text: dramaVerdict(record.answers.length), size: 13 }],
  ];
  const font = (size: number, bold?: boolean) => {
    ink.font = `${bold ? 700 : 500} ${size}px "Gmarket Sans", sans-serif`;
  };
  const rowsAt = (scale: number) => sections.flatMap((section, sectionIndex) => {
    return section.flatMap(({ text, size, bold }, lineIndex) => {
      const pointSize = size * scale;
      font(pointSize, bold);
      return wrap(ink, text, contentWidth).map((text, rowIndex) => ({
        text, size: pointSize, bold,
        gap: sectionIndex > 0 && lineIndex === 0 && rowIndex === 0 ? 12 * scale : 0,
        height: pointSize * 1.36,
      }));
    });
  });
  let scale = 1;
  let rows = rowsAt(scale);
  const total = () => rows.reduce((sum, row) => sum + row.height + row.gap, 0);
  while (total() > height - 20 && scale > 0.53) {
    scale -= 0.04;
    rows = rowsAt(scale);
  }

  let y = (height - total()) / 2 - 3;
  for (const row of rows) {
    y += row.gap;
    font(row.size, row.bold);
    ink.fillStyle = row.bold ? '#44382c' : '#55473c';
    ink.globalAlpha = row.bold ? .93 : .87;
    ink.fillText(row.text, inset, y + row.size);
    y += row.height;
  }

  // Follow the printed rule and the page crease with one continuous surface for all the text.
  const outerTop = 284;
  const outerBottom = 252;
  const spine = 641;
  const paperTop = 117;
  const paperBottom = 553;
  const edgeSlope = (outerBottom - outerTop) / (paperBottom - paperTop);
  const centreY = top + height / 2;
  const outerEdge = outerTop + edgeSlope * (centreY - paperTop);
  const bend = (x: number, y: number) => {
    const u = (x - outerEdge) / (spine - outerEdge);
    const depth = (y - paperTop) / (paperBottom - paperTop);
    return (14 * u + 7 * u ** 2 + 4 * u ** 4) * (1 - .28 * depth);
  };
  const pageInk = document.createElement('canvas');
  pageInk.width = width;
  pageInk.height = height + Math.ceil(bend(left + width, top));
  const warped = pageInk.getContext('2d');
  if (!warped) return;
  for (let column = 0; column < width; column++) {
    const x = left + column;
    const topShift = bend(x + .5, top);
    const bottomShift = bend(x + .5, top + height);
    warped.drawImage(inkLayer, column * resolution, 0, resolution, inkLayer.height,
      column, topShift, 1, height + bottomShift - topShift);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.transform(1, 0, edgeSlope, 1, -edgeSlope * centreY, 0);
  ctx.drawImage(pageInk, left, top);
  ctx.restore();
}

function photoInto(ctx: CanvasRenderingContext2D, image: CanvasImageSource, source: Rect, target: Rect, angle: number) {
  const [sx, sy, sw, sh] = source;
  const [x, y, width, height] = target;
  const scale = Math.max(width / sw, height / sh);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate(angle);
  ctx.drawImage(
    image, sx + (sw - cropWidth) / 2, sy + (sh - cropHeight) / 2,
    cropWidth, cropHeight, -width / 2, -height / 2, width, height,
  );
  ctx.restore();
}

function canvasForWorld() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  return canvas;
}

async function outfitCutout(record: DiaryRecord) {
  const canvas = canvasForWorld();
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const layers = await Promise.all(outfitLayers.map(async (slot) => {
    const garment = record.outfit[slot];
    return garment && { garment, image: await imageOf(asset(garment.id)) };
  }));
  for (const layer of layers) {
    if (!layer?.image) continue;
    const { garment, image } = layer;
    const [x, y, width, height] = fitted(record.gender, garment, Boolean(record.outfit.outer));
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const paintedWidth = image.naturalWidth * scale;
    ctx.drawImage(image, x + (width - paintedWidth) / 2, y, paintedWidth, image.naturalHeight * scale);
  }
  return canvas;
}

async function renderDiary(record: DiaryRecord) {
  const [background, photo, outfit] = await Promise.all([
    imageOf(asset('diary')), imageOf(record.photo), outfitCutout(record),
  ]);
  await Promise.allSettled([
    document.fonts.load('500 16px "Gmarket Sans"'),
    document.fonts.load('700 16px "Gmarket Sans"'),
  ]);
  const canvas = canvasForWorld();
  const ctx = canvas.getContext('2d');
  if (!ctx || !background) return null;
  ctx.drawImage(background, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  writePage(ctx, record);

  ctx.save();
  ctx.beginPath();
  ctx.rect(...layout.diaryRight);
  ctx.clip();
  if (photo) {
    photoInto(ctx, photo, [0, 0, photo.naturalWidth, photo.naturalHeight], [713, 184, 194, 256], -0.028);
  }
  if (outfit) {
    ctx.translate(889, 391);
    ctx.rotate(0.20);
    ctx.scale(0.78, 0.78);
    ctx.translate(-912, -450);
    ctx.drawImage(outfit, 0, 0);
  }
  ctx.restore();
  return canvas;
}

export async function saveDiary(record: DiaryRecord) {
  const canvas = await renderDiary(record);
  if (canvas) download(canvas.toDataURL('image/png'), 'back-to-2016-diary.png');
}
