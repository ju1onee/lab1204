import type { Asset } from './assets';
import type { Rect } from './layout';
import type { Gender } from './story';

export type Slot = 'top' | 'bottom' | 'outer' | 'dress';
type Fit = readonly [width: number, height: number, topOffset?: number];
export type Garment = {
  id: Asset;
  name: string;
  slot: Slot;
  fit: Fit;
};
export type Outfit = Partial<Record<Slot, Garment>>;

const item = (id: Asset, name: string, slot: Slot, fit: Fit): Garment => ({ id, name, slot, fit });
const raglan = item('raglan', '하늘색 나그랑 티', 'top', [178, 185]);
const hoodie = item('hoodie', '트레셔 후드티', 'top', [197, 194, -19]);
const turtleneck = item('turtleneck', '줄무늬 목폴라', 'top', [175, 193, -10]);
const tiedJeans = item('tiedJeans', '체크 셔츠를 두른 청바지', 'bottom', [150, 240]);
const plaidPants = item('plaidPants', '블랙 그레이 체크 팬츠', 'bottom', [116, 233]);
const dinosaurSuit = item('dinosaurSuit', '초록 공룡 후드 올인원', 'dress', [169, 390, -32]);
const giraffeSuit = item('giraffeSuit', '주황빛 기린 후드 우주복', 'dress', [169, 390, -32]);

export const closet: Record<Gender, readonly Garment[]> = {
  male: [
    item('oliveBomber', '올리브 카키 항공 점퍼', 'top', [210, 190]),
    item('cableKnit', '라이트 그레이 케이블 니트', 'top', [183, 186]),
    item('colorblockKnit', '그레이 아이보리 네이비 컬러블록 니트', 'top', [183, 183]),
    item('charcoalBomber', '다크 차콜 봄버 재킷', 'top', [210, 190]),
    hoodie,
    item('plaid', '체크 셔츠', 'top', [185, 181]),
    turtleneck,
    item('redJersey', '빨간 저지', 'top', [210, 193, -3]),
    raglan,
    item('sukajan', '자수 스카잔', 'top', [207, 181]),
    item('stripeTee', '네이비 줄무늬 반팔', 'top', [176, 167, 4]),
    dinosaurSuit,
    giraffeSuit,
    plaidPants,
    tiedJeans,
    item('blackRippedJeans', '무릎 찢김 블랙 스키니진', 'bottom', [109, 234]),
    item('denimMale', '진청 롤업 청바지', 'bottom', [117, 226]),
    item('jogger', '회색 조거팬츠', 'bottom', [109, 224]),
  ],
  female: [
    item('stripeLong', '초록 줄무늬 긴팔', 'top', [178, 197]),
    raglan,
    item('kirsh', '키르시 맨투맨', 'top', [190, 186, -4]),
    hoodie,
    turtleneck,
    item('burgundyBowBlouse', '버건디 리본 화이트 블라우스', 'top', [180, 183]),
    item('floralBowBlouse', '핑크 플로럴 리본 블라우스', 'top', [184, 183]),
    item('tweedVestBlouse', '체크 트위드 베스트와 리본 블라우스', 'top', [180, 183]),
    item('offshoulder', '핑크 오프숄더', 'top', [184, 163, 23]),
    item('dress', '노란 체크 원피스', 'dress', [163, 291]),
    giraffeSuit,
    dinosaurSuit,
    item('denimFemale', '진청 롤업 청바지', 'bottom', [114, 240]),
    tiedJeans,
    plaidPants,
    item('leggings', '줄무늬 레깅스', 'bottom', [99, 235]),
    item('tweedSkirt', '더블 버튼 트위드 미니 스커트', 'bottom', [143, 121]),
    item('burgundySkirt', '버건디 플레어 스커트', 'bottom', [145, 125]),
    item('whiteTennis', '흰 테니스스커트', 'bottom', [143, 120]),
    item('denimShorts', '롤업 청반바지', 'bottom', [132, 127]),
    item('pinkTennis', '핑크 테니스스커트', 'bottom', [143, 121]),
  ],
};

const wardrobeSlots: Record<Gender, readonly Rect[]> = {
  male: [
    [286, 230, 40, 231], [326, 230, 29, 236], [355, 230, 27, 240], [382, 230, 40, 240],
    [422, 230, 35, 237], [457, 230, 29, 242], [486, 230, 23, 234], [509, 230, 34, 237],
    [543, 230, 34, 234], [577, 230, 48, 234], [625, 230, 48, 223], [673, 223, 64, 337],
    [737, 223, 62, 339], [829, 230, 27, 330], [856, 230, 38, 328], [894, 230, 36, 316],
    [930, 230, 33, 314], [963, 230, 30, 314],
  ],
  female: [
    [189, 193, 27, 185], [216, 193, 31, 180], [247, 193, 46, 185], [293, 193, 56, 186],
    [349, 193, 30, 185], [379, 193, 48, 178], [427, 193, 45, 178], [472, 193, 81, 178],
    [568, 207, 64, 213], [632, 207, 74, 260], [720, 214, 81, 316], [801, 214, 79, 316],
    [896, 207, 48, 231], [944, 207, 43, 231], [987, 207, 49, 236], [1036, 207, 55, 234],
    [194, 440, 71, 115], [265, 440, 76, 132], [341, 440, 66, 115], [407, 440, 63, 109],
    [470, 440, 80, 126],
  ],
};

export function hanger(gender: Gender, index: number): Rect {
  return wardrobeSlots[gender][index];
}

type HangerProfile = {
  x: number;
  rail: number;
  hook: number;
  crown: number;
  shoulders?: readonly [left: number, leftY: number, right: number, rightY: number];
};
const hangerProfiles: Record<Gender, readonly HangerProfile[]> = {
  male: [
    { x: 333, rail: 211, hook: -2, crown: 17, shoulders: [11, 38, 12, 39] },
    { x: 361, rail: 211, hook: -1, crown: 18, shoulders: [11, 38, 14, 41] },
    { x: 391, rail: 211, hook: -1, crown: 17, shoulders: [12, 38, 12, 40] },
    { x: 418, rail: 211, hook: 0, crown: 18, shoulders: [12, 40, 13, 38] },
    { x: 451, rail: 211, hook: -1, crown: 17, shoulders: [10, 37, 11, 40] },
    { x: 486, rail: 211, hook: 0, crown: 17, shoulders: [11, 39, 13, 37] },
    { x: 515, rail: 211, hook: -2, crown: 17, shoulders: [7, 34, 8, 33] },
    { x: 547, rail: 211, hook: 0, crown: 18, shoulders: [9, 39, 12, 38] },
    { x: 578, rail: 211, hook: -2, crown: 18, shoulders: [13, 40, 14, 42] },
    { x: 613, rail: 211, hook: -1, crown: 17, shoulders: [12, 40, 13, 39] },
    { x: 653, rail: 211, hook: 1, crown: 18, shoulders: [11, 40, 13, 41] },
    { x: 706, rail: 211, hook: 0, crown: 19 },
    { x: 764, rail: 211, hook: 1, crown: 21 },
  ],
  female: [
    { x: 222, rail: 172, hook: -1, crown: 18, shoulders: [14, 39, 12, 39] },
    { x: 255, rail: 172, hook: -2, crown: 18, shoulders: [14, 40, 13, 39] },
    { x: 295, rail: 172, hook: -2, crown: 18, shoulders: [14, 39, 13, 40] },
    { x: 334, rail: 172, hook: -1, crown: 18, shoulders: [10, 35, 13, 38] },
    { x: 374, rail: 172, hook: -2, crown: 18, shoulders: [7, 31, 9, 33] },
    { x: 416, rail: 172, hook: -1, crown: 18, shoulders: [11, 37, 11, 36] },
    { x: 463, rail: 172, hook: -1, crown: 18, shoulders: [13, 40, 12, 38] },
    { x: 514, rail: 172, hook: -2, crown: 18, shoulders: [11, 38, 11, 39] },
    { x: 614, rail: 184, hook: 0, crown: 17, shoulders: [37, 57, 37, 58] },
    { x: 669, rail: 184, hook: 3, crown: 17, shoulders: [36, 54, 34, 53] },
    { x: 768, rail: 184, hook: 0, crown: 37 },
    { x: 835, rail: 184, hook: 0, crown: 27 },
  ],
};

export function hangerSource(gender: Gender, garment: Garment) {
  const index = closet[gender].findIndex((item) => item.id === garment.id);
  return hangerProfiles[gender][index];
}

export const outfitLayers = ['bottom', 'dress', 'top', 'outer'] as const;

export function fitted(gender: Gender, garment: Garment, underOuter: boolean): Rect {
  const [width, height, offset = 0] = garment.fit;
  const centre = gender === 'male' ? 911 : 913;
  const top = garment.slot === 'bottom' ? 403 : 284;
  const scale = garment.slot === 'bottom' ? 1.02 : underOuter && garment.slot === 'top' ? 0.65 : 0.83;
  return [centre - (width * scale) / 2, top + offset * 0.45, width * scale, height * scale];
}

export function choose(outfit: Outfit, garment: Garment): Outfit {
  const result = { ...outfit };
  if (result[garment.slot]?.id === garment.id) {
    delete result[garment.slot];
    return result;
  }
  if (garment.slot === 'dress') {
    delete result.top;
    delete result.bottom;
  }
  if (garment.slot === 'top' || garment.slot === 'bottom') delete result.dress;
  result[garment.slot] = garment;
  return result;
}

export const hasOutfit = (outfit: Outfit) => Boolean(outfit.dress || (outfit.top && outfit.bottom));
