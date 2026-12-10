export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    Object.assign(this, {
      name: '',
      character: 'female',
      scene: 'start',
      outfit: {},
      outfitImage: '',
      fashionScore: 0,
      photo: '',
      filter: '',
      stickers: [],
      post: '',
      dramaScore: 0,
      dramaCorrect: 0,
      completed: [false, false, false, false],
    });
  }
}
