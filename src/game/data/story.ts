import type { Asset } from './assets';

export type Gender = 'female' | 'male';
export type Scene =
  | 'start'
  | 'setup'
  | 'intro'
  | 'past'
  | 'dressing'
  | 'wardrobe'
  | 'outfitRack'
  | 'dressed'
  | 'street'
  | 'streetPhone'
  | 'camera'
  | 'message'
  | 'bus'
  | 'busPhone'
  | 'facebook'
  | 'busReturn'
  | 'living'
  | 'drama'
  | 'livingReturn'
  | 'outro'
  | 'diary'
  | 'ending'
  | 'diaryReplay';
export type Effect = 'fade' | 'door' | 'location' | 'sleep';

export const dialogue = {
  intro: [
    '아.. 요즘 전공 시험도 많고 취준도 해야 하고 너무 힘들다..',
    '어렸을 땐 이런 걱정도 안 하고 그냥 놀기만 했는데..',
    '하루만 옛날로 돌아가고 싶다..',
    '공부하느라 밤을 샜더니 너무 피곤하네..',
    '잠깐 눈 좀 붙여야겠다..',
  ],
  past: [
    '어..? 여기가 어디지?',
    '잠깐, 내 옛날 방이잖아?',
    '설마 2016년으로 돌아온 거야???',
    '2016년 12월 18일..',
    '헐, 오늘 민지랑 약속이 있잖아! 시간이 얼마 안 남았어.',
    '빨리 옷 갈아입어야겠다.',
  ],
  dressing: ['오늘 무슨 옷을 입고 나가볼까?'],
  dressed: ['좋아, 이 정도면 완벽한데?', '이제 빨리 나가보자.'],
  street: ['얘는 도대체 언제 오는 거야!', '뭐하면서 기다리지?', '아! 기다리는 동안 스노우로 사진이나 찍을까?'],
  message: ['뭐야..  여기까지 왔는데.', '어쩔 수 없지. 그냥 집에 가야겠다.'],
  bus: [
    '오랜만에 민지 만나고 싶었는데 결국 못 만났네.. 너무 아쉽다..',
    '페이스북이라도 들어가 볼까?',
    '2016년엔 다들 어떻게 지냈는지 궁금하네.',
  ],
  busReturn: ['어, 벌써 도착했네.', '얼른 집에 가서 쉬어야겠다.'],
  living: ['맞다. 곧 드라마 본방사수 할 시간인데!'],
  livingReturn: [
    '드라마도 옷도 페이스북도 다 너무 오랜만이다..',
    '이때는 이런 것들만으로도 즐거웠는데..',
    '오늘 하루 정말 많은 일이 있었네.',
    '옛 추억에 빠져있었더니, 이제 좀 졸리다..',
  ],
  outro: ['어…?', '다 꿈이었나?', '근데 이건 뭐지? 못 보던 건데'],
  diary: [
    '그때는 그냥 평범한 하루였는데, 지금 생각하니 참 좋았구나.',
    '어쩌면 지금의 내 모습도 10년 전의 내가 바라던 대학생의 모습이겠지?',
  ],
} as const;

export const friendMessage = '미안ㅠㅠ 나 갑자기 일이 생겨서 오늘 못 볼 듯..';
export const suggestions = [
  '갑자기 약속 취소됨;;',
  '지나고 보면 다 추억이겠지..',
  '약속은 취소됐지만 사진은 잘 나왔다 ㅇㅈ?',
];
export const friendPosts = [
  {
    id: 'friend-jiu',
    name: '김지우',
    text: '하 감히 나를 건드려?? 진짜 짜증나네.. 누군지 알고 싶으면 페메해',
    time: '방금 전',
    tone: 'rose',
  },
  { id: 'friend-minseo', name: '박민서', text: '오늘 하늘이 참 예뻐서, 네가 보고 싶었어.', time: '11분 전', tone: 'sky' },
  { id: 'friend-minji', name: '민지', text: '좋페, 좋탐', time: '17분 전', tone: 'yellow' },
  { id: 'friend-yujin', name: '이유진', text: '헤어짐. 언급 ㄴㄴ', time: '29분 전', tone: 'gray' },
  { id: 'friend-seoyeon', name: '한서연', text: '오늘 태양의 후예 막방 실화냐?', time: '1시간 전', tone: 'lavender' },
] as const;
export const reactions = [
  { name: '김지우', text: 'ㅇㄱㄹㅇ' },
  { name: '박민서', text: '사진 잘 나왔다ㅋㅋㅋ' },
  { name: '이유진', text: '감성 무엇…' },
  { name: '한서연', text: 'ㅋㅋㅋㅋㅋㅋ' },
] as const;

export const questions = [
  {
    show: '태양의 후예',
    line: '사과할까요, ____할까요?',
    blanks: ['고백'],
    image: 'drama1',
    audio: 'dramaAudio1',
    video: 'dramaConfess',
  },
  {
    show: '태양의 후예',
    line: '의사면 남친 없겠네요? ____.\n군인이면 여친 없겠네요? ____.',
    blanks: ['바빠서', '빡세서'],
    image: 'drama2',
    audio: 'dramaAudio2',
    video: 'dramaBusy',
  },
  {
    show: '도깨비',
    line: '날이 좋아서, 날이 좋지 않아서, 날이 ____.\n____.',
    blanks: ['적당해서', '모든 날이 좋았다'],
    image: 'drama4',
    audio: 'dramaAudio4',
    video: 'dramaEveryDay',
  },
  {
    show: '도깨비',
    line: '저 시집갈게요 아저씨한테.\n전 암만 생각해도 아저씨가 도깨비 맞는 것 같거든요.\n____.',
    blanks: ['사랑해요'],
    image: 'drama5',
    audio: 'dramaAudio5',
    video: 'dramaLove',
  },
] as const satisfies readonly {
  show: string;
  line: string;
  blanks: readonly string[];
  image: Asset;
  audio: Asset;
  video: Asset;
}[];

export function dramaVerdict(score: number) {
  if (score < 2) return '공부만 하셨나봐요. 오늘 다시 정주행하시는건 어때요?';
  if (score < 4) return '조금만 더 노력하면 드라마 고수가 될 수 있어요. 화이팅!';
  return '당신을 드라마 고수로 인정합니다!';
}
