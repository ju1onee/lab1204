export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  node.append(...children);
  return node;
}

export function button(label, action, className = 'btn') {
  const node = el('button', { class: className, type: 'button' }, label);
  node.addEventListener('click', action);
  return node;
}

export function download(url, filename) {
  const link = el('a', { href: url, download: filename });
  link.click();
}

export function png(canvas) {
  return canvas.toDataURL('image/png');
}

export function stagePoint(event, stage) {
  const bounds = stage.getBoundingClientRect();
  return [
    ((event.clientX - bounds.left) * 1280) / bounds.width,
    ((event.clientY - bounds.top) * 720) / bounds.height,
  ];
}
