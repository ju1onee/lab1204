import { AssetManager } from './core/AssetManager.js';
import { AudioManager } from './core/AudioManager.js';
import { GameState } from './core/GameState.js';
import { SceneManager } from './core/SceneManager.js';
import { TransitionManager } from './core/TransitionManager.js';
import { audioFiles, avatars, backgrounds, propImages, SIZE, stickerImages } from './data/settings.js';
import { StartScene } from './scenes/StartScene.js';
import { CharacterSelectScene } from './scenes/CharacterSelectScene.js';
import { StoryScene } from './scenes/StoryScene.js';
import { DressUpScene } from './scenes/DressUpScene.js';
import { PhoneScene } from './scenes/PhoneScene.js';
import { CameraScene } from './scenes/CameraScene.js';
import { FacebookScene } from './scenes/FacebookScene.js';
import { DramaGameScene } from './scenes/DramaGameScene.js';
import { DiaryScene } from './scenes/DiaryScene.js';

const story = (label, chapter, music) => ({ type: StoryScene, label, chapter, music });
const registry = {
  start: { type: StartScene, label: '시작 화면', music: 'title' },
  character: {
    type: CharacterSelectScene,
    label: '캐릭터 만들기',
    music: 'title',
    hint: '이름과 캐릭터를 선택하세요',
  },
  intro: story('현재의 방'),
  past: story('2016년의 방', 1, 'morning'),
  dressing: story('옷방', 1, 'morning'),
  dressUp: {
    type: DressUpScene,
    label: '드레스업',
    chapter: 1,
    music: 'morning',
    hint: '클릭 또는 끌어서 착용',
  },
  dressed: story('옷방', 1, 'morning'),
  street: story('약속 장소', 2, 'street'),
  phoneCamera: {
    type: PhoneScene,
    label: '스마트폰',
    chapter: 2,
    music: 'street',
    hint: '카메라 아이콘을 클릭하세요',
  },
  camera: {
    type: CameraScene,
    label: '감성 카메라',
    chapter: 2,
    music: 'street',
    hint: '스티커는 사진 위에서 끌어 옮길 수 있어요',
  },
  message: story('친구의 메시지', 2, 'street'),
  bus: story('집에 가는 버스', 3, 'bus'),
  phoneSocial: {
    type: PhoneScene,
    label: '스마트폰',
    chapter: 3,
    music: 'bus',
    hint: '페이스북 아이콘을 클릭하세요',
  },
  facebook: {
    type: FacebookScene,
    label: '페이스북 뉴스피드',
    chapter: 3,
    music: 'bus',
    hint: '오늘을 기억할 글을 남겨 보세요',
  },
  busReturn: story('도착한 버스', 3, 'bus'),
  living: story('저녁의 거실', 4),
  drama: {
    type: DramaGameScene,
    label: '태양의 후예 · 대사 맞히기',
    chapter: 4,
    hint: 'Enter 또는 제출 버튼',
  },
  livingReturn: story('저녁의 거실', 4),
  outro: story('다시 현재의 방'),
  diary: {
    type: DiaryScene,
    label: '나의 2016년 다이어리',
    music: 'ending',
    hint: '오늘의 기록을 PNG로 저장할 수 있어요',
  },
};

async function getJson(name) {
  const response = await fetch(new URL('./data/' + name + '.json', import.meta.url));
  if (!response.ok) throw new Error('게임 데이터 ' + name + '을 읽을 수 없습니다.');
  return response.json();
}

const viewport = document.querySelector('#viewport');
const stage = document.querySelector('#stage');
const ui = document.querySelector('#scene-ui');
new ResizeObserver(() => {
  stage.style.transform = `scale(${viewport.clientWidth / SIZE.width})`;
}).observe(viewport);

async function boot() {
  const [dialogues, clothes, facebook, drama] = await Promise.all([
    getJson('dialogues'),
    getJson('clothes'),
    getJson('facebookPosts'),
    getJson('dramaQuestions'),
  ]);
  const assets = new AssetManager();
  const items = Object.values(clothes).flat();
  await assets.load([
    ...Object.values(backgrounds),
    ...Object.values(avatars),
    ...Object.values(propImages),
    ...Object.values(stickerImages),
    ...items.map((item) => item.thumb || item.image),
    ...drama.map((question) => question.image),
  ]);
  const state = new GameState();
  const audio = new AudioManager(audioFiles, document.querySelector('#sound'));
  const transitions = new TransitionManager(document.querySelector('#transition'), stage);
  new window.p5((p) => {
    let manager;
    p.preload = () => items.forEach((item) => assets.loadSprite(p, item.image));
    p.setup = () => {
      p.pixelDensity(1);
      const canvas = p.createCanvas(SIZE.width, SIZE.height);
      canvas.parent('canvas-root');
      canvas.elt.setAttribute('aria-hidden', 'true');
      p.frameRate(60);
      manager = new SceneManager(
        { p, assets, audio, data: { dialogues, clothes, facebook, drama }, state, ui, stage },
        transitions,
        registry,
      );
      canvas.elt.addEventListener('pointerdown', (event) => manager.input('mousePressed', event));
      stage.addEventListener('pointermove', (event) => manager.input('mouseDragged', event));
      stage.addEventListener('pointerup', (event) => manager.input('mouseReleased', event));
      stage.addEventListener('pointercancel', (event) => manager.input('mouseReleased', event));
      document.addEventListener('keydown', (event) => {
        if (!event.repeat && !event.defaultPrevented) manager.input('keyPressed', event);
      });
      addEventListener('pagehide', () => manager.scene?.stopCapture?.());
      manager.enter('start');
    };
    p.draw = () => {
      manager?.scene.update(performance.now());
      manager?.scene.draw();
    };
  });
}

boot().catch((error) => {
  console.error(error);
  const message = document.createElement('p');
  message.className = 'panel';
  message.role = 'alert';
  message.textContent = '게임을 불러오지 못했어요. 개발 서버에서 페이지를 다시 열어 주세요.';
  ui.append(message);
});
