import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Background, Dialogue, HomeConfirm, HomeIcon, Hotspot, Stage } from './components/common';
import { asset, preload, type Asset } from './data/assets';
import { box, layout, type Rect } from './data/layout';
import { dialogue, friendMessage, questions, type Effect, type Gender, type Scene } from './data/story';
import { AudioManager } from './systems/audio';
import { Camera, type CameraShot } from './scenes/Camera';
import { Facebook, type SocialRecord } from './scenes/Facebook';
import { Drama, firstDrama, previousDrama } from './scenes/Drama';
import { Diary, saveDiary, type DiaryRecord } from './scenes/Diary';
import { OutfitRack, Wardrobe } from './scenes/Wardrobe';

type Play = Omit<DiaryRecord, 'post' | 'gender'> & { gender: Gender | null; social: SocialRecord };
const blank = (): Play => ({
  name: '',
  gender: null,
  outfit: {},
  photo: '',
  filter: '',
  social: { text: '', likes: 0, comments: [] },
  answers: [],
});

type StoryId = Exclude<keyof typeof dialogue, 'diary'>;
type Destination = readonly [Scene, Effect?];
type StoryConfig = { art?: Asset; next: Destination; hotspot?: readonly [Rect, string] };
const storyScenes: Record<StoryId, StoryConfig> = {
  intro: { art: 'introDecember', next: ['past', 'sleep'] },
  past: { next: ['dressing', 'door'], hotspot: [layout.pastDoor, '옷방 문 열기'] },
  dressing: { next: ['wardrobe'], hotspot: [layout.closet, '옷장 열기'] },
  dressed: { next: ['street', 'location'] },
  street: { art: 'street', next: ['streetPhone'] },
  message: { art: 'streetPhone', next: ['bus', 'location'] },
  bus: { art: 'bus', next: ['busPhone'] },
  busReturn: { art: 'bus', next: ['living', 'location'] },
  living: { art: 'living', next: ['drama'], hotspot: [layout.remote, '리모컨으로 TV 켜기'] },
  livingReturn: { art: 'living', next: ['outro', 'sleep'] },
  outro: { art: 'outroDecember', next: ['diary'], hotspot: [layout.diary, '다이어리 펼치기'] },
};

const fadeDurations = {
  fade: [500, 500], door: [1000, 1000], location: [1750, 1750], sleep: [2350, 1420],
} as const satisfies Record<Effect, readonly [number, number]>;

const nextArt: Partial<Record<Scene, readonly Asset[]>> = {
  start: ['introDecember'],
  intro: ['pastRoomFemale', 'pastRoomMale', 'closetFemale', 'closetMale'],
  past: ['wardrobeMale', 'wardrobeFemaleFilled'],
  dressing: ['rackDressedFemale', 'rackDressedMale'],
  outfitRack: ['street', 'streetPhone'],
  street: ['streetPhone'],
  camera: ['bus', 'busPhone'],
  bus: ['facebook', 'living'],
  living: questions.map(({ image }) => image),
  drama: ['outroDecember', 'diary'],
};

function Setup({ play, finish }: { play: Play; finish: (name: string, gender: Gender) => void }) {
  const [name, setName] = useState(play.name);
  const [gender, setGender] = useState<Gender | null>(play.gender);
  return (
    <>
      <Background art="introDay" />
      <div className="setup-shade" />
      <form
        className="setup paper"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && gender) finish(name.trim(), gender);
        }}
      >
        <h1>2016년의 나는 어떤 모습이었을까?</h1>
        <label htmlFor="name">이름</label>
        <input
          id="name"
          maxLength={14}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="이름을 입력해 주세요"
          required
        />
        <fieldset>
          <legend>성별</legend>
          <div className="actions gender-controls">
            <button
              type="button"
              className="btn"
              aria-pressed={gender === 'female'}
              onClick={() => setGender('female')}
            >
              여자
            </button>
            <button
              type="button"
              className="btn"
              aria-pressed={gender === 'male'}
              onClick={() => setGender('male')}
            >
              남자
            </button>
          </div>
        </fieldset>
        <button className="btn primary" disabled={!name.trim() || !gender} type="submit">
          확인
        </button>
      </form>
    </>
  );
}

function Story({
  id,
  play,
  go,
  active,
  startAt,
  saveLine,
}: {
  id: StoryId;
  play: Play;
  go: (scene: Scene, effect?: Effect) => void;
  active: boolean;
  startAt: number;
  saveLine: (line: number) => void;
}) {
  const [line, setLine] = useState(startAt);
  const [unlocked, setUnlocked] = useState(false);
  const [remoteHover, setRemoteHover] = useState(false);
  const [entered, setEntered] = useState(false);
  const [messageVisible, setMessageVisible] = useState(false);
  const [answerVisible, setAnswerVisible] = useState(id !== 'message');
  const messageTime = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (active) setEntered(true);
  }, [active]);
  useEffect(() => {
    if (id !== 'message' || !active || answerVisible) return;
    messageTime.current ??= performance.now();
    setMessageVisible(true);
    const timer = window.setTimeout(
      () => setAnswerVisible(true),
      Math.max(0, 2_000 - (performance.now() - messageTime.current)),
    );
    return () => window.clearTimeout(timer);
  }, [id, active, answerVisible]);
  const step = storyScenes[id];
  const male = play.gender === 'male';
  const art = id === 'past'
    ? (male ? 'pastRoomMale' : 'pastRoomFemale')
    : step.art || (male ? 'closetMale' : 'closetFemale');
  const focus =
    id === 'past' && (line === 3 || line === 4)
      ? 'calendar'
      : id === 'outro' && (line >= 2 || unlocked)
        ? 'diary'
        : remoteHover && id === 'living' ? 'remote' : undefined;
  const glance = entered && (id === 'past' || id === 'outro');
  return (
    <>
      {id === 'dressed' ? (
        <OutfitRack gender={play.gender || 'female'} outfit={play.outfit} />
      ) : (
        <div className="story-art" data-focus={focus}>
          <div className="story-backdrop" data-motion={glance ? 'glance' : undefined}>
            <Background art={art} />
          </div>
          {unlocked && step.hotspot && (
            <Hotspot rect={step.hotspot[0]} label={step.hotspot[1]} action={() => go(...step.next)}
              onHover={id === 'living' ? setRemoteHover : undefined} />
          )}
        </div>
      )}
      {id === 'message' && messageVisible && (
        <aside className="message-notice" style={box(layout.phoneMessage)}>
          <div className="kakao-badge" aria-hidden="true">
            TALK
          </div>
          <div>
            <strong>민지 · 방금</strong>
            <p>{friendMessage}</p>
          </div>
        </aside>
      )}
      {answerVisible && <Dialogue
        name={play.name}
        lines={dialogue[id]}
        active={active}
        startAt={startAt}
        onLine={(next) => {
          saveLine(next);
          setLine(next);
          setUnlocked(false);
          setRemoteHover(false);
        }}
        done={() => {
          if (step.hotspot) setUnlocked(true);
          else go(...step.next);
        }}
      />}
      {unlocked && step.hotspot && (
        <button
          type="button"
          className="btn primary portrait-continue"
          aria-label={'계속: ' + step.hotspot[1]}
          onClick={() => go(...step.next)}
        >
          {step.hotspot[1]} →
        </button>
      )}
    </>
  );
}

export function App() {
  const [audio] = useState(() => new AudioManager());
  const [enabled, setEnabled] = useState(true);
  const [volume, setVolume] = useState(0.35);
  const [scene, setScene] = useState<Scene>('start');
  const [play, setPlay] = useState<Play>(blank);
  const [drama, setDrama] = useState(firstDrama);
  const [cameraShot, setCameraShot] = useState<CameraShot>();
  const [confirm, setConfirm] = useState(false);
  const [phase, setPhase] = useState<{ step: 'out' | 'hold' | 'in'; duration?: number; eyelids?: boolean }>();
  const sceneContent = useRef<HTMLDivElement>(null);
  const blocked = useRef(false);
  const history = useRef<Scene[]>([]);
  const lines = useRef<Partial<Record<keyof typeof dialogue, number>>>({});
  const entrySound = useRef<Asset | undefined>(undefined);
  const transition = useRef(0);
  const updateSocial = (patch: Partial<SocialRecord>) =>
    setPlay((state) => ({ ...state, social: { ...state.social, ...patch } }));
  const gender = play.gender || 'female';
  const diary = { ...play, gender, post: play.social.text };
  const active = !phase && !confirm;

  function navigate(next: Scene, effect: Effect, mode: 'forward' | 'back' | 'reset') {
    if (blocked.current || (next === scene && mode !== 'reset')) return;
    blocked.current = true;
    if (mode === 'forward') history.current.push(scene);
    if (mode === 'back') history.current.pop();
    if (mode === 'reset') history.current = [];
    audio.stopEffect();
    entrySound.current = mode === 'forward' && next === 'past' ? 'birdSound' : undefined;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [out, inside] = reduced ? [18, 18] : fadeDurations[effect];
    const eyelids = effect === 'sleep' && !reduced;
    setPhase({ step: 'out', duration: out, eyelids });
    function reveal() {
      setPhase({ step: 'in', duration: inside, eyelids });
      transition.current = window.setTimeout(() => {
        setPhase(undefined);
        blocked.current = false;
      }, inside);
    }
    transition.current = window.setTimeout(() => {
      setScene(next);
      if (effect === 'sleep') {
        setPhase({ step: 'hold' });
        transition.current = window.setTimeout(reveal, 2_000);
      } else reveal();
    }, out);
  }

  const go = (next: Scene, effect: Effect = 'fade') => navigate(next, effect, 'forward');
  function back() {
    const previous = history.current.at(-1);
    if (previous) navigate(previous, 'fade', 'back');
  }

  function home() {
    setConfirm(false);
    audio.setDramaMode(false);
    setPlay(blank());
    setDrama(firstDrama());
    setCameraShot(undefined);
    lines.current = {};
    navigate('start', 'fade', 'reset');
  }

  useEffect(() => () => clearTimeout(transition.current), []);
  useEffect(() => nextArt[scene]?.forEach(preload), [scene]);
  useEffect(() => {
    if (!active || !entrySound.current) return;
    audio.playEffect(asset(entrySound.current));
    entrySound.current = undefined;
  }, [scene, active, audio]);
  useEffect(() => {
    function navigateWithKeyboard(event: KeyboardEvent) {
      if ((event.key !== 'Enter' && event.key !== 'ArrowLeft') || !active || event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest('[role="dialog"],[contenteditable],select,input[type="range"]')) return;
      if (event.key === 'Enter') {
        if (target instanceof Element && target.closest('button,a[href],input,textarea')) return;
        const nextButton = sceneContent.current?.querySelector<HTMLButtonElement>('button[data-enter-next]:not(:disabled)');
        if (nextButton) {
          event.preventDefault();
          nextButton.click();
        }
        return;
      }
      if ((target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) && target.selectionEnd) return;
      if (scene === 'drama') {
        const earlier = previousDrama(drama);
        if (earlier) {
          event.preventDefault();
          setDrama(earlier);
          return;
        }
      }
      if (history.current.length) {
        event.preventDefault();
        back();
      }
    }
    window.addEventListener('keydown', navigateWithKeyboard);
    return () => window.removeEventListener('keydown', navigateWithKeyboard);
  });
  let content;
  if (scene in storyScenes) {
    const id = scene as StoryId;
    content = <Story id={id} play={play} active={active} go={go} startAt={lines.current[id] || 0}
      saveLine={(line) => { lines.current[id] = line; }} />;
  }
  else
    switch (scene) {
      case 'start':
        content = (
          <>
            <Background art="introDay" />
            <div className="title-wash" />
            <section className="title-copy">
              <time className="title-date" dateTime="2016-12-18">
                2016.12.18
              </time>
              <h1>
                Back to <em>2016..</em>
              </h1>
              <p>10년 전의 나로 돌아가, 하루를 살아보기</p>
            </section>
            <button
              className="btn primary title-start"
              aria-keyshortcuts="Enter"
              data-enter-next
              onClick={() => {
                audio.start();
                go('setup');
              }}
            >
              게임 시작 <span aria-hidden="true">→</span>
            </button>
          </>
        );
        break;
      case 'setup':
        content = (
          <Setup
            play={play}
            finish={(name, selected) => {
              if (play.gender && play.gender !== selected) {
                setPlay({ ...blank(), name, gender: selected });
                setCameraShot(undefined);
                setDrama(firstDrama());
                lines.current = {};
              } else {
                setPlay((state) => ({ ...state, name, gender: selected }));
              }
              go('intro');
            }}
          />
        );
        break;
      case 'wardrobe':
        content = (
          <Wardrobe
            gender={gender}
            outfit={play.outfit}
            change={(outfit) => setPlay((state) => ({ ...state, outfit }))}
            finish={() => go('outfitRack')}
          />
        );
        break;
      case 'outfitRack':
        content = (
          <OutfitRack gender={gender} outfit={play.outfit} redo={back} finish={() => go('dressed')} />
        );
        break;
      case 'streetPhone':
        content = (
          <>
            <Background art="streetPhone" />
            <Hotspot rect={layout.snowIcon} label="SNOW 열기" icon action={() => go('camera')} />
          </>
        );
        break;
      case 'camera':
        content = (
          <Camera
            shot={cameraShot}
            setShot={setCameraShot}
            finish={(photo, filter) => {
              setPlay((state) => ({ ...state, photo, filter }));
              go('message');
            }}
          />
        );
        break;
      case 'busPhone':
        content = (
          <>
            <Background art="busPhone" />
            <Hotspot rect={layout.facebookIcon} label="페이스북 열기" icon action={() => go('facebook')} />
          </>
        );
        break;
      case 'facebook':
        content = (
          <Facebook
            name={play.name}
            photo={play.photo}
            post={play.social}
            update={updateSocial}
            finish={() => go('busReturn')}
          />
        );
        break;
      case 'drama':
        content = (
          <Drama
            audio={audio}
            active={active}
            progress={drama}
            change={setDrama}
            finish={(answers) => {
              setPlay((state) => ({ ...state, answers }));
              go('livingReturn');
            }}
          />
        );
        break;
      case 'diary':
        content = (
          <>
            <Diary record={diary} />
            <Dialogue name={play.name} lines={dialogue.diary} active={active} startAt={lines.current.diary || 0}
              onLine={(line) => { lines.current.diary = line; }} done={() => go('ending')} />
          </>
        );
        break;
      case 'diaryReplay':
        content = (
          <>
            <Diary record={diary} />
            <div className="scene-actions actions">
              <button className="btn" onClick={() => void saveDiary(diary)}>
                다이어리 저장
              </button>
              <button className="btn primary" onClick={back}>
                엔딩으로
              </button>
            </div>
          </>
        );
        break;
      case 'ending':
        content = (
          <section className="ending">
            <h1>
              당신의 2016년은
              <br />
              어떤 모습이었나요?
            </h1>
            <div className="actions">
              <button className="btn" onClick={() => go('diaryReplay')}>
                나의 기록 보기
              </button>
              <button className="btn" onClick={() => void saveDiary(diary)}>
                다이어리 저장
              </button>
              <button className="btn primary" onClick={() => setConfirm(true)}>
                처음으로 돌아가기
              </button>
            </div>
          </section>
        );
        break;
    }

  return (
    <div className="immersive-game">
      <Stage scene={scene}>
        <div
          className="scene-content"
          key={scene}
          inert={!active}
          ref={sceneContent}
        >
          {content}
        </div>
        <div className="sound-hud" aria-label="음악 설정" inert={!active}>
          <button
            type="button"
            className="audio-toggle"
            aria-label={enabled ? '음악 일시정지' : '음악 재생'}
            onClick={() => {
              audio.setEnabled(!enabled);
              setEnabled(!enabled);
            }}
          >
            {enabled ? '♪' : '♪×'}
          </button>
          <input
            type="range"
            aria-label="음량"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            style={{ '--volume-fill': `${volume * 100}%` } as CSSProperties}
            onChange={(event) => {
              const next = Number(event.target.value);
              audio.setVolume(next);
              setVolume(next);
            }}
          />
        </div>
        <nav className="game-navigation" aria-label="화면 이동" inert={!active}>
          <button
            type="button"
            className="home-control"
            aria-label="홈"
            title="홈"
            onClick={() => setConfirm(true)}
          >
            <HomeIcon />
          </button>
        </nav>
        {phase && (
          <div
            key={phase.step}
            className={`transition ${phase.step}${phase.eyelids ? ' eyelids' : ''}`}
            style={{ animationDuration: phase.duration === undefined ? undefined : `${phase.duration}ms` }}
            aria-hidden="true"
          />
        )}
        {confirm && <HomeConfirm leave={home} cancel={() => setConfirm(false)} />}
      </Stage>
    </div>
  );
}
