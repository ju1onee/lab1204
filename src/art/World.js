import { avatars, backgrounds, outfitOrder } from '../data/settings.js';

export function background(scene, id) {
  const { p, assets } = scene;
  const image = assets.get(backgrounds[id]);
  p.background('#93717b');
  if (image) p.drawingContext.drawImage(image, 0, 0, p.width, p.height);
}

export function outfitArt(ctx, assets, type, outfit, box) {
  const layers = [avatars[type], ...outfitOrder.map((group) => outfit[group]?.image)];
  for (const path of layers) {
    const image = assets.get(path);
    if (image) ctx.drawImage(image, ...box);
  }
}

export function frameCover(ctx, image, x, y, width, height, flip = false) {
  const iw = image.videoWidth || image.naturalWidth || image.width;
  const ih = image.videoHeight || image.naturalHeight || image.height;
  if (!iw || !ih) return;
  const scale = Math.max(width / iw, height / ih);
  const cropW = width / scale;
  const cropH = height / scale;
  ctx.save();
  if (flip) {
    ctx.translate(x * 2 + width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(image, (iw - cropW) / 2, (ih - cropH) / 2, cropW, cropH, x, y, width, height);
  ctx.restore();
}

export function tinyPhone(p, x, y) {
  p.push();
  p.translate(x, y);
  p.stroke('#655065');
  p.strokeWeight(3);
  p.fill('#f7e5d4');
  p.rect(0, 0, 110, 151, 18);
  p.fill('#9c8bab');
  p.rect(8, 17, 94, 112, 4);
  p.noStroke();
  p.fill('#ceb9c2');
  p.circle(55, 140, 10);
  p.fill('#ffebdc');
  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(23);
  p.text('✦', 55, 70);
  p.pop();
}

export function busWindows(p, elapsed) {
  const context = p.drawingContext;
  for (let i = 0; i < 4; i++) {
    const x = 18 + i * 316;
    p.push();
    context.save();
    context.beginPath();
    context.roundRect(x, 185, 299, 214, 9);
    context.clip();
    const sky = context.createLinearGradient(0, 185, 0, 399);
    sky.addColorStop(0, '#d8a0a6');
    sky.addColorStop(0.8, '#f2c29f');
    context.fillStyle = sky;
    context.fillRect(x, 185, 299, 214);
    p.noStroke();
    p.fill('#ffe0a9');
    p.circle(1144, 249, 63);
    for (let j = -1; j < 15; j++) {
      const sx = j * 112 - ((elapsed * 0.022) % 112);
      p.fill(j % 2 ? '#9d869a' : '#ae8c97');
      p.rect(sx, 330 - ((j + 2) % 4) * 13, 103, 86, 1);
    }
    for (let j = 0; j < 10; j++) {
      const sx = j * 162 - ((elapsed * 0.05) % 162);
      p.fill('#a5a08b');
      p.circle(sx + 40, 379, 73);
      p.fill('#d3a288');
      p.rect(sx + 29, 364, 13, 55);
    }
    context.restore();
    p.noFill();
    p.stroke('#775b70');
    p.strokeWeight(6);
    p.rect(x, 185, 299, 214, 9);
    p.pop();
  }
}

export function deskDiary(p) {
  p.push();
  p.translate(720, 456);
  p.rotate(-0.1);
  p.stroke('#af7285');
  p.strokeWeight(2);
  p.fill('#f0c1bf');
  p.rect(-79, -37, 175, 68, 7);
  p.fill('#e7d3be');
  p.rect(-76, 29, 166, 8, 3);
  p.fill('#813f59');
  p.noStroke();
  p.textSize(14);
  p.textAlign(p.CENTER, p.CENTER);
  p.text('2016  /  DIARY', 8, 0);
  p.pop();
}

export function busDoor(p) {
  p.push();
  p.stroke('#665269');
  p.strokeWeight(5);
  p.fill('#8e758b');
  p.rect(1086, 128, 169, 345, 8);
  p.fill('#cfada8');
  p.rect(1098, 140, 144, 317, 4);
  p.fill('#a88d9c');
  p.rect(1106, 154, 58, 179, 4);
  p.rect(1176, 154, 58, 179, 4);
  p.stroke('#e4b7a3');
  p.strokeWeight(5);
  p.line(1169, 350, 1169, 451);
  p.noStroke();
  p.fill('#594554');
  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(14);
  p.text('하차문', 1170, 383);
  p.pop();
}

export function remote(p) {
  p.push();
  p.translate(679, 483);
  p.rotate(-0.15);
  p.fill('#604858');
  p.stroke('#b98f8b');
  p.strokeWeight(3);
  p.rect(0, -15, 129, 31, 7);
  p.noStroke();
  p.fill('#d37b83');
  p.circle(111, 0, 10);
  p.fill('#c1a4aa');
  for (const x of [23, 37, 51, 65, 79]) p.circle(x, 0, 6);
  p.pop();
}
