export const SIZE = { width: 1280, height: 720 };
export const DATE = '2016년 6월 18일';

export const backgrounds = {
  cover: 'assets/backgrounds/cover.png',
  night: 'assets/backgrounds/room-night.svg',
  morning: 'assets/backgrounds/room-morning.svg',
  dressing: 'assets/backgrounds/dressing.svg',
  street: 'assets/backgrounds/street.svg',
  bus: 'assets/backgrounds/bus.svg',
  living: 'assets/backgrounds/living.svg',
};
export const avatars = {
  female: 'assets/characters/female.svg',
  male: 'assets/characters/male.svg',
};
export const audioFiles = {
  title: 'assets/audio/title.wav',
  morning: 'assets/audio/morning.wav',
  street: 'assets/audio/street.wav',
  bus: 'assets/audio/bus.wav',
  ending: 'assets/audio/ending.wav',
  shutter: 'assets/audio/shutter.wav',
  message: 'assets/audio/message.wav',
  tv: 'assets/audio/tv.wav',
  correct: 'assets/audio/correct.wav',
  wrong: 'assets/audio/wrong.wav',
};
export const outfitOrder = ['bottom', 'top', 'shoes', 'outer', 'accessory'];
export const outfitLabels = {
  top: '상의',
  bottom: '하의',
  outer: '아우터',
  shoes: '신발',
  accessory: '액세서리',
};
export const recommendations = {
  female: ['sweat', 'tennis', 'denim', 'white', 'choker'],
  male: ['check', 'skinny', 'bomber', 'white', 'cap'],
};
export const outfitCombos = [
  ['sweat', 'tennis', 9],
  ['check', 'skinny', 8],
  ['bomber', 'cap', 8],
];
export const fitting = {
  avatar: [111, 77, 376, 592],
  drop: {
    top: [125, 233, 347, 174],
    bottom: [144, 378, 309, 183],
    outer: [123, 211, 351, 222],
    shoes: [142, 555, 317, 99],
    accessory: [113, 77, 374, 433],
  },
};
export const photoBounds = [72, 76, 640, 562];
export const stickerImages = { dog: '', cat: '', heart: '', star: '', flowers: '', blush: '' };
export const propImages = { street: '', bus: '', busReturn: '', living: '', outro: '' };

export const hotspots = {
  past: { target: [1047, 119, 172, 379], text: '옷방으로 가기', next: 'dressing' },
  dressing: { target: [40, 85, 378, 429], text: '옷장 열기', next: 'dressUp', effect: 'closet' },
  dressed: { target: [1035, 99, 185, 423], text: '약속 장소로 가기', next: 'street' },
  street: { target: [914, 345, 113, 155], text: '스마트폰 꺼내기', next: 'phoneCamera', effect: 'phone' },
  message: { target: [511, 476, 258, 49], text: '집으로 돌아가기', next: 'bus', visible: true },
  bus: { target: [957, 343, 115, 151], text: '스마트폰 열기', next: 'phoneSocial', effect: 'phone' },
  busReturn: { target: [1084, 127, 175, 332], text: '버스에서 내리기', next: 'living' },
  living: {
    target: [655, 446, 174, 67],
    text: '리모컨 누르기',
    next: 'drama',
    effect: 'tv',
    sound: 'tv',
    origin: [710, 228],
  },
  outro: { target: [633, 413, 195, 90], text: '다이어리 펼치기', next: 'diary', effect: 'diary' },
};
