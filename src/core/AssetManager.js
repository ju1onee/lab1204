export class AssetManager {
  constructor() {
    this.images = new Map();
  }

  async load(paths) {
    await Promise.all(
      [...new Set(paths.filter(Boolean))].map(
        (path) =>
          new Promise((resolve) => {
            const image = new Image();
            image.onload = () => {
              this.images.set(path, image);
              resolve();
            };
            image.onerror = () => {
              console.warn('이미지 경로를 확인해 주세요.', path);
              resolve();
            };
            image.src = path;
          }),
      ),
    );
  }

  get(path) {
    return this.images.get(path);
  }

  loadSprite(p, path) {
    p.loadImage(
      path,
      (image) => this.images.set(path, image.canvas),
      () => {
        console.warn('의상 이미지 경로를 확인해 주세요.', path);
      },
    );
  }
}
