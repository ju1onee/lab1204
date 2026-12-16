import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { Background, download } from '../components/common';
import { asset, type Asset } from '../data/assets';
import { box, layout } from '../data/layout';
import { createTracker, facePose, type FacePoint, type FacePose } from '../systems/face';

const stickers = [
  ['rabbit', '토끼', 1.34, 0.91],
  ['bear', '곰돌이', 1.54, 0.84],
  ['fox', '여우', 1.24, 0.48],
  ['pinkMouse', '핑크 쥐', 1.43, 0.85],
  ['purpleMouse', '보라 쥐', 1.43, 0.85],
  ['cucumber', '오이 마스크팩', 1.05, 0.35],
] as const satisfies ReadonlyArray<readonly [Asset, string, number, number]>;

const styles = [
  ['연분홍', '#f2abc9', 'saturate(.78) brightness(1.08)', 0.34],
  ['포근한 오후', '#ffc58f', 'sepia(.34) saturate(.93) brightness(1.06)', 0.30],
  ['필름', '#bb8c62', 'sepia(.48) contrast(.91)', 0.31],
  ['선명하게', '#79bed1', 'saturate(1.28) contrast(1.07)', 0.30],
  ['옛날 셀카', '#c5b2e6', 'brightness(1.12) contrast(.87)', 0.34],
] as const;

type Sticker = (typeof stickers)[number];
type Tone = (typeof styles)[number];
export type CameraShot = { photo: string; filter: string };
const width = 560;
const toolbarHeight = 98;
const height = Math.round((width * (layout.cameraScreen[3] - toolbarHeight)) / layout.cameraScreen[2]);

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function paintFrame(
  canvas: HTMLCanvasElement,
  source: HTMLVideoElement | HTMLImageElement,
  tone: Tone | undefined,
  faces: NormalizedLandmark[][],
  manual: FacePose | undefined,
  filter: Sticker | undefined,
  sticker: HTMLImageElement | undefined,
  cucumber: HTMLImageElement | undefined,
) {
  const context = canvas.getContext('2d');
  const realWidth = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const realHeight = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!context || !realWidth || !realHeight) return false;
  const scale = Math.max(width / realWidth, height / realHeight);
  const left = (width - realWidth * scale) / 2;
  const top = (height - realHeight * scale) / 2;
  const project = (p: { x: number; y: number }) => ({
    x: left + p.x * realWidth * scale,
    y: top + p.y * realHeight * scale,
  });
  context.save();
  context.filter = tone?.[2] || 'none';
  context.drawImage(source, left, top, realWidth * scale, realHeight * scale);
  context.restore();
  if (tone) {
    context.save();
    context.globalAlpha = tone[3];
    context.fillStyle = tone[1];
    context.fillRect(0, 0, width, height);
    context.restore();
  }

  if (!filter || !sticker) return false;
  if (!faces.length && manual) paintSticker(context, manual, project, filter, sticker, cucumber);
  let mouthOpen = false;
  for (const points of faces) {
    const pose = facePose(points, project);
    if (paintSticker(context, pose, project, filter, sticker, cucumber, points)) mouthOpen = true;
  }
  return mouthOpen;
}

function paintSticker(
  context: CanvasRenderingContext2D,
  pose: FacePose,
  project: (point: FacePoint) => FacePoint,
  filter: Sticker,
  sticker: HTMLImageElement,
  cucumber: HTMLImageElement | undefined,
  points?: NormalizedLandmark[],
) {
  const filterWidth = pose.width * filter[2];
  const mask = filter[0] === 'cucumber';
  const filterHeight = mask
    ? pose.height * 1.14
    : (filterWidth * sticker.naturalHeight) / sticker.naturalWidth;
  const anchor = ['rabbit', 'bear', 'pinkMouse', 'purpleMouse'].includes(filter[0]) ? pose.nose : pose.eyes;
  context.save();
  context.translate(anchor.x, anchor.y);
  context.rotate(pose.angle);
  context.drawImage(sticker, -filterWidth / 2, -filterHeight * filter[3], filterWidth, filterHeight);
  context.restore();

  const mouthOpen = mask && Boolean(points && pose.height > 0 &&
    Math.abs(project(points[14]).y - project(points[13]).y) / pose.height > 0.068);
  if (mouthOpen && cucumber && points) {
    const eyeSlices = [
      { outside: 33, inside: 133, cropX: 49 },
      { outside: 263, inside: 362, cropX: 309 },
    ];
    for (const { outside, inside, cropX } of eyeSlices) {
      const a = project(points[outside]),
        b = project(points[inside]);
      const x = (a.x + b.x) / 2,
        y = (a.y + b.y) / 2;
      const radius = pose.width * 0.17;
      context.save();
      context.translate(x, y);
      context.rotate(pose.angle);
      context.beginPath();
      context.ellipse(0, 0, radius, radius * 0.89, 0, 0, 2 * Math.PI);
      context.clip();
      context.drawImage(cucumber, cropX, 196, 181, 160, -radius, -radius * 0.89, radius * 2, radius * 1.78);
      context.restore();
    }
  }
  return mouthOpen;
}

export function Camera({ finish, shot, setShot }: {
  finish: (photo: string, filter: string) => void;
  shot?: CameraShot;
  setShot: (shot: CameraShot | undefined) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const filtersPanel = useRef<HTMLDivElement>(null);
  const stylesPanel = useRef<HTMLDivElement>(null);
  const tracker = useRef<FaceLandmarker | undefined>(undefined);
  const stickerArt = useRef<HTMLImageElement | undefined>(undefined);
  const cucumberArt = useRef<HTMLImageElement | undefined>(undefined);
  const fallback = useRef<HTMLImageElement | undefined>(undefined);
  const stream = useRef<MediaStream | null>(null);
  const flashTimer = useRef(0);
  const [live, setLive] = useState(false);
  const [needsCamera, setNeedsCamera] = useState(!shot);
  const [filter, setFilter] = useState<Sticker>();
  const [tone, setTone] = useState<Tone>();
  const [manual, setManual] = useState<FacePose>();
  const capture = shot?.photo;
  const [status, setStatus] = useState('카메라 준비 중…');
  const [hasFace, setHasFace] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const ready = useRef(false);

  useEffect(() => {
    if (!needsCamera) return;
    let disposed = false;
    const stop = (feed: MediaStream | null) => feed?.getTracks().forEach((track) => track.stop());
    const enter = async () => {
      try {
        const feed = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'user' } },
          audio: false,
        });
        if (disposed || !video.current) {
          stop(feed);
          return;
        }
        stream.current = feed;
        video.current.srcObject = feed;
        await video.current.play();
        if (!disposed) {
          setLive(true);
          setStatus('');
        }
      } catch {
        if (disposed) return;
        stop(stream.current);
        stream.current = null;
        void loadImage(asset('street'))
          .then((image) => {
            if (!disposed) fallback.current = image;
          })
          .catch(() => {});
        setStatus('카메라를 사용할 수 없어 거리 풍경으로 촬영해요.');
      }
    };
    void enter();
    return () => {
      disposed = true;
      stop(stream.current);
      stream.current = null;
      clearTimeout(flashTimer.current);
    };
  }, [needsCamera]);

  useEffect(() => {
    if (!live) return;
    let disposed = false;
    void createTracker('VIDEO')
      .then((engine) => {
        if (disposed) engine.close();
        else tracker.current = engine;
      })
      .catch(() => {});
    return () => {
      disposed = true;
      tracker.current?.close();
      tracker.current = undefined;
    };
  }, [live]);

  useEffect(() => {
    let disposed = false;
    stickerArt.current = undefined;
    cucumberArt.current = undefined;
    if (filter) {
      void loadImage(asset(filter[0] === 'cucumber' ? 'mask' : filter[0]))
        .then((image) => {
          if (!disposed) stickerArt.current = image;
        })
        .catch(() => {});
      if (filter[0] === 'cucumber')
        void loadImage(asset('cucumber'))
          .then((image) => {
            if (!disposed) cucumberArt.current = image;
          })
          .catch(() => {});
    }
    return () => {
      disposed = true;
    };
  }, [filter]);

  useEffect(() => {
    if (capture) return;
    let frame = 0;
    let lastTime = -Infinity;
    let lastVideo = -1;
    let faces: NormalizedLandmark[][] = [];
    let seen = false;
    let opened = false;
    setHasFace(false);
    setMouthOpen(false);
    ready.current = false;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const target = canvas.current;
      const input = live ? video.current : fallback.current;
      if (!target || !input || (input instanceof HTMLVideoElement && input.readyState < 2)) return;
      if (
        tracker.current &&
        filter &&
        input instanceof HTMLVideoElement &&
        input.currentTime !== lastVideo &&
        now - lastTime > 75
      ) {
        try {
          faces = tracker.current.detectForVideo(input, now).faceLandmarks;
        } catch {
          faces = [];
          tracker.current.close();
          tracker.current = undefined;
        }
        lastTime = now;
        lastVideo = input.currentTime;
      }
      if (seen !== Boolean(faces.length)) {
        seen = Boolean(faces.length);
        setHasFace(seen);
      }
      const open = paintFrame(
        target,
        input,
        tone,
        faces,
        manual,
        filter,
        stickerArt.current,
        cucumberArt.current,
      );
      if (opened !== open) {
        opened = open;
        setMouthOpen(open);
      }
      ready.current = true;
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [capture, filter, live, manual, tone]);

  function place(event: PointerEvent<HTMLCanvasElement>) {
    if (!filter || hasFace || !live) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (1 - (event.clientX - bounds.left) / bounds.width) * width;
    const y = ((event.clientY - bounds.top) / bounds.height) * height;
    setManual({
      eyes: { x, y },
      nose: { x, y: y + height * 0.05 },
      width: width * 0.34,
      height: height * 0.31,
      angle: 0,
    });
  }

  function snap() {
    const preview = canvas.current;
    if (!preview || !ready.current || capture) return;
    let image = preview;
    if (live) {
      image = document.createElement('canvas');
      image.width = width;
      image.height = height;
      const context = image.getContext('2d');
      if (!context) return;
      context.translate(width, 0);
      context.scale(-1, 1);
      context.drawImage(preview, 0, 0);
    }
    setShot({ photo: image.toDataURL('image/png'), filter: filter?.[1] || tone?.[0] || '기본' });
    setFlash(true);
    clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(false), 170);
  }

  function focusChoices(panel: HTMLDivElement | null) {
    panel?.querySelector('button')?.focus({ preventScroll: true });
    if (matchMedia('(max-width: 670px) and (orientation: portrait)').matches)
      panel?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <>
      <Background art="streetPhone" />
      <video ref={video} playsInline muted hidden />
      <div className="camera-phone" style={box(layout.cameraScreen)}>
        <div className="camera-image" style={{ bottom: toolbarHeight }}>
          {capture ? (
            <img src={capture} alt="촬영한 사진" />
          ) : (
            <canvas
              ref={canvas}
              width={width}
              height={height}
              className={live ? 'mirrored' : undefined}
              onPointerDown={place}
              aria-label="카메라 미리보기"
            />
          )}
          {status && !capture && (
            <span className="camera-permission" role="status">
              {status}
            </span>
          )}
        </div>
        <div className="camera-toolbar" style={{ height: toolbarHeight }}>
          {capture ? <span className="shutter shutter-preview" aria-hidden="true" /> : (
            <>
              <button className="camera-tool" type="button" onClick={() => focusChoices(stylesPanel.current)}>
                필터
              </button>
              <button className="shutter" type="button" aria-label="사진 촬영" onClick={snap}>
                <img src={asset('shutter')} alt="" />
              </button>
              <button className="camera-tool" type="button" onClick={() => focusChoices(filtersPanel.current)}>
                얼굴 스티커
              </button>
            </>
          )}
        </div>
        {flash && <div className="camera-flash" aria-hidden="true" />}
      </div>
      <aside className="camera-control paper" aria-label="SNOW 카메라">
        {shot ? (
          <>
            <h2>오늘의 사진</h2>
            <div className="control-stack">
              <button className="btn" onClick={() => { setNeedsCamera(true); setShot(undefined); }}>
                다시 찍기
              </button>
              <button className="btn" onClick={() => download(shot.photo, '2016-selfie.png')}>
                사진 저장
              </button>
              <button
                className="btn primary"
                onClick={() => finish(shot.photo, shot.filter)}
              >
                완료
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>SNOW</h2>
            <h3>얼굴 스티커</h3>
            <div className="filter-grid" ref={filtersPanel}>
              <button
                className="filter-btn plain"
                aria-pressed={!filter}
                onClick={() => {
                  setFilter(undefined);
                  setManual(undefined);
                }}
              >
                기본
              </button>
              {stickers.map((item) => (
                <button
                  type="button"
                  className="filter-btn"
                  aria-pressed={filter === item}
                  key={item[0]}
                  title={item[1]}
                  aria-label={item[1]}
                  onClick={() => {
                    setFilter(item);
                    setManual(undefined);
                  }}
                >
                  <img src={asset(item[0])} alt="" />
                </button>
              ))}
            </div>
            {filter?.[0] === 'cucumber' && (
              <p className="tracking-note" aria-live="polite">
                {mouthOpen ? '오이가 올라왔어요!' : '입을 벌리면 오이가 올라와요.'}
              </p>
            )}
            {filter && !hasFace && live && filter[0] !== 'cucumber' && (
              <p className="tracking-note">얼굴이 보이지 않으면 사진에서 위치를 눌러 주세요.</p>
            )}
          </>
        )}
      </aside>
      {!capture && (
        <aside className="photo-styles paper">
          <h3>필터</h3>
          <div className="style-options" ref={stylesPanel}>
            {styles.map((item) => (
              <button
                type="button"
                key={item[0]}
                aria-label={item[0]}
                aria-pressed={tone === item}
                title={item[0]}
                style={{ '--tone': item[1] } as React.CSSProperties}
                onClick={() => setTone(tone === item ? undefined : item)}
              />
            ))}
          </div>
        </aside>
      )}
    </>
  );
}
