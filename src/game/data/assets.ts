import manifest from './asset-manifest.json';

export type Asset = keyof typeof manifest;
export const mediaRoot = `${import.meta.env.BASE_URL}media/`;
export const asset = (id: Asset) => mediaRoot + manifest[id].file;
export const music = (['music1', 'music2', 'music3', 'music4'] as const).map(asset);

const preloaded = new Set<Asset>();

export function preload(id: Asset) {
  if (preloaded.has(id)) return;
  preloaded.add(id);
  const img = new Image();
  img.onerror = () => preloaded.delete(id);
  img.src = asset(id);
}
