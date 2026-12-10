import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { asset, type Asset } from '../data/assets';
import { box, WORLD_WIDTH, type Rect } from '../data/layout';
import type { Scene } from '../data/story';

const presentScenes = new Set<Scene>(['start', 'setup', 'intro', 'outro', 'diary', 'diaryReplay', 'ending']);

export function Stage({ scene, children }: { scene: Scene; children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const resize = () => setScale(element.clientWidth / WORLD_WIDTH);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="game-frame" data-scene={scene} data-year={presentScenes.has(scene) ? '2026' : '2016'} ref={container}>
      <main
        className="game-stage"
        style={{ transform: `scale(${scale})` }}
        data-hotspots={new URLSearchParams(location.search).has('hotspots') || undefined}
      >
        {children}
      </main>
    </div>
  );
}

export function PhoneControl({ rect, label, action, hint }: {
  rect: Rect; label: string; action: () => void; hint?: boolean;
}) {
  return (
    <button
      className="phone-control"
      type="button"
      style={box(rect)}
      onClick={action}
      aria-label={label}
      title={label}
      data-hint={hint || undefined}
    />
  );
}

export function Background({ art }: { art: Asset }) {
  return <img className="scene-background" src={asset(art)} alt="" draggable={false} />;
}

export function Hotspot({
  rect,
  label,
  action,
  showHint = true,
  onHover,
  icon = false,
}: {
  rect: Rect;
  label: string;
  action: () => void;
  showHint?: boolean;
  onHover?: (hovered: boolean) => void;
  icon?: boolean;
}) {
  return (
    <button
      className="image-hotspot"
      type="button"
      style={box(rect)}
      onClick={action}
      onPointerEnter={() => onHover?.(true)}
      onPointerLeave={() => onHover?.(false)}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) onHover?.(true);
      }}
      onBlur={() => onHover?.(false)}
      aria-label={label}
      aria-keyshortcuts="Enter"
      title={label}
      data-enter-next
      data-hint={showHint || undefined}
      data-icon={icon || undefined}
    >
      <span aria-hidden="true">{label}</span>
    </button>
  );
}

export function Dialogue({
  name,
  lines,
  done,
  active,
  onLine,
  startAt = 0,
}: {
  name: string;
  lines: readonly string[];
  done: () => void;
  active: boolean;
  onLine?: (line: number) => void;
  startAt?: number;
}) {
  const [index, setIndex] = useState(startAt);
  const [visible, setVisible] = useState(startAt ? Array.from(lines[startAt]).length : 0);
  const lastSeen = useRef(startAt);
  const current = lines[index];
  const letters = Array.from(current || '');
  const letterCount = letters.length;
  useEffect(() => {
    if (!active || !current) return;
    const timer = setInterval(() => setVisible((count) => Math.min(letterCount, count + 1)), 46);
    return () => clearInterval(timer);
  }, [current, letterCount, active]);

  function advance() {
    if (!active || !current) return;
    if (visible < letters.length) setVisible(letters.length);
    else if (index + 1 === lines.length) {
      setIndex(lines.length);
      done();
    } else {
      const next = index + 1;
      setVisible(next <= lastSeen.current ? Array.from(lines[next]).length : 0);
      lastSeen.current = Math.max(lastSeen.current, next);
      setIndex(next);
      onLine?.(next);
    }
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.repeat || event.isComposing || !active || event.defaultPrevented ||
          event.ctrlKey || event.altKey || event.metaKey ||
          (event.target instanceof Element &&
            event.target.closest('input,textarea,select,[contenteditable],[role=dialog]'))) return;
      if (event.key === 'ArrowLeft' && index > 0) {
        event.preventDefault();
        const previous = index - 1;
        setIndex(previous);
        setVisible(Array.from(lines[previous]).length);
        onLine?.(previous);
        return;
      }
      const advanceKey = event.key === 'Enter' || event.code === 'Space';
      const focusedControl = event.target instanceof Element && event.target.closest('button,a[href]');
      if (!current || (event.key !== 'ArrowRight' && (!advanceKey || focusedControl))) return;
      event.preventDefault();
      advance();
    }
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  });
  if (!current) return null;
  return (
    <button type="button" className="dialogue" onClick={advance} aria-label="다음 대사">
      <strong className="speaker">{name}</strong>
      <span className="dialogue-line">{letters.slice(0, visible).join('')}</span>
      <span className="dialogue-next" aria-hidden="true">
        {visible < letters.length ? '· · ·' : '▼'}
      </span>
    </button>
  );
}

export function HomeIcon() {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m3 11 9-8 9 8M6 9v11h4v-5h4v5h4V9"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HomeConfirm({ leave, cancel }: { leave: () => void; cancel: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const restore = document.activeElement;
    cancelButton.current?.focus();
    return () => {
      if (restore instanceof HTMLElement) restore.focus();
    };
  }, []);
  return (
    <div
      className="confirm-shade"
      onKeyDown={(event) => {
        if (event.key === 'Escape') cancel();
        if (event.key === 'Tab') {
          const buttons = dialog.current?.querySelectorAll('button');
          if (buttons?.length !== 2) return;
          event.preventDefault();
          (document.activeElement === buttons[0] ? buttons[1] : buttons[0]).focus();
        }
      }}
    >
      <div
        className="confirm-dialog paper"
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-title"
      >
        <h2 id="home-title">처음 화면으로 돌아갈까요?</h2>
        <p>진행 중인 내용은 초기화됩니다.</p>
        <div className="actions">
          <button ref={cancelButton} className="btn" onClick={cancel}>
            취소
          </button>
          <button className="btn primary" onClick={leave}>
            돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}

export const download = (data: string, name: string) => {
  const link = document.createElement('a');
  link.download = name;
  link.href = data;
  link.click();
};
