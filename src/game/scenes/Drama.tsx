import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Background } from '../components/common';
import { asset } from '../data/assets';
import { box, layout } from '../data/layout';
import { dramaVerdict, questions } from '../data/story';
import type { AudioManager } from '../systems/audio';

type Result = 'correct' | 'wrong' | 'timeout';
type PlaybackIssue = 'autoplay' | 'media';
type Stage = 'question' | 'feedback' | 'video' | 'next' | 'summary';
type DramaProgress = { index: number; stage: Stage; grades: Result[] };

export const firstDrama = (): DramaProgress => ({ index: 0, stage: 'question', grades: [] });

export function previousDrama(progress: DramaProgress): DramaProgress | undefined {
  const { index, stage, grades } = progress;
  if (stage === 'summary') return { index: index - 1, stage: 'video', grades };
  if (stage === 'next') return { ...progress, stage: 'video' };
  if (stage === 'feedback' || stage === 'video') {
    return { index, stage: 'question', grades: grades.slice(0, index) };
  }
  if (index > 0) return { index: index - 1, stage: 'video', grades: grades.slice(0, index) };
}

const feedback = { correct: '정답', wrong: '오답', timeout: '시간 초과' };
const questionDurationMs = 30_000;
const hintDelayMs = 15_000;
const feedbackDurationMs = 2_000;
const countdownSeconds = 3;
const videoEndFadeSeconds = 1.15;
const videoSkipFadeMs = 480;
const normalize = (value: string) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const initialHint = (answer: string) => answer.replace(/[가-힣]/g, (letter) =>
  initials[Math.floor((letter.charCodeAt(0) - 0xac00) / 588)],
);

function Round({
  index,
  active,
  audio,
  stage,
  result,
  grade,
  showVideo,
  videoEnded,
  next,
}: {
  index: number;
  active: boolean;
  audio: AudioManager;
  stage: Stage;
  result?: Result;
  grade: (result: Result) => void;
  showVideo: () => void;
  videoEnded: () => void;
  next: () => void;
}) {
  const quiz = questions[index];
  const lineParts = quiz.line.split('____');
  const [draft, setDraft] = useState<string[]>(() => quiz.blanks.map(() => ''));
  const [remaining, setRemaining] = useState(questionDurationMs);
  const [countdown, setCountdown] = useState(countdownSeconds);
  const [playbackIssue, setPlaybackIssue] = useState<PlaybackIssue>();
  const timeLeft = useRef(questionDurationMs);
  const deadline = useRef(0);
  const fields = useRef<(HTMLInputElement | null)[]>([]);
  const composition = useRef(false);
  const questionAudio = useRef<HTMLAudioElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const skipStart = useRef<number | undefined>(undefined);
  const showHint = remaining <= questionDurationMs - hintDelayMs;

  useEffect(() => {
    if (!active || stage !== 'question') return;
    const track = questionAudio.current;
    if (!timeLeft.current) {
      timeLeft.current = questionDurationMs;
      setRemaining(questionDurationMs);
    }
    if (video.current?.readyState) video.current.currentTime = 0;
    deadline.current = performance.now() + timeLeft.current;
    if (track) audio.playDramaQuestion(track);
    fields.current[0]?.focus({ preventScroll: true });
    const timer = window.setInterval(() => {
      timeLeft.current = Math.max(0, deadline.current - performance.now());
      setRemaining(timeLeft.current);
      if (timeLeft.current === 0) {
        grade('timeout');
        clearInterval(timer);
      }
    }, 45);
    return () => {
      if (track) audio.pauseDramaQuestion(track);
      timeLeft.current = Math.max(0, deadline.current - performance.now());
      clearInterval(timer);
    };
  }, [active, stage, grade, audio]);

  useEffect(() => {
    if (!active || stage !== 'feedback') return;
    const timer = window.setTimeout(showVideo, feedbackDurationMs);
    return () => clearTimeout(timer);
  }, [active, stage, showVideo]);

  useEffect(() => {
    setCountdown(countdownSeconds);
    if (!active || stage !== 'next') return;
    const endTime = performance.now() + countdownSeconds * 1_000;
    const update = window.setInterval(() => {
      const seconds = Math.ceil((endTime - performance.now()) / 1_000);
      if (seconds > 0) setCountdown(seconds);
      else {
        clearInterval(update);
        next();
      }
    }, 45);
    return () => clearInterval(update);
  }, [active, stage, next]);

  useEffect(() => {
    const clip = video.current;
    if (stage !== 'video' || !active || !clip) return;
    let cancelled = false;
    if (clip.ended) clip.currentTime = 0;
    audio.setDramaVideo(clip);
    skipStart.current = undefined;
    let frame = 0;

    function skip(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.ctrlKey ||
          event.metaKey || (event.key !== 'Enter' && event.code !== 'Space' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      skipStart.current ??= performance.now();
    }

    function fade(now: number) {
      if (!clip) return;
      const naturalGain = Number.isFinite(clip.duration)
        ? Math.min(1, Math.max(0, (clip.duration - clip.currentTime) / videoEndFadeSeconds)) : 1;
      const skipGain = skipStart.current === undefined ? 1
        : Math.max(0, 1 - (now - skipStart.current) / videoSkipFadeMs);
      audio.setDramaVideoGain(clip, Math.min(naturalGain, skipGain));
      if (skipGain === 0) {
        clip.pause();
        next();
      } else frame = requestAnimationFrame(fade);
    }

    frame = requestAnimationFrame(fade);
    window.addEventListener('keydown', skip);
    void clip.play().catch(async (error: unknown) => {
      if (cancelled) return;
      if (error instanceof DOMException && error.name === 'NotAllowedError' && !clip.muted) {
        clip.muted = true;
        try {
          await clip.play();
          return;
        } catch {
          // Offer a play button if the browser also blocks muted autoplay.
        }
      }
      if (!cancelled) setPlaybackIssue(clip.error ? 'media' : 'autoplay');
    });
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', skip);
      cancelAnimationFrame(frame);
      clip.pause();
      audio.clearDramaVideo(clip);
    };
  }, [stage, active, audio, next]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (composition.current || !active || stage !== 'question' || draft.some((value) => !normalize(value))) return;
    if (performance.now() >= deadline.current) {
      setRemaining(0);
      grade('timeout');
      return;
    }
    grade(quiz.blanks.every((answer, n) => normalize(answer) === normalize(draft[n])) ? 'correct' : 'wrong');
  }

  function retryPlayback() {
    const clip = video.current;
    if (clip) void clip.play().catch(() => setPlaybackIssue(clip.error ? 'media' : 'autoplay'));
  }

  return (
    <section className="drama-screen">
      {stage === 'question' && <audio ref={questionAudio} src={asset(quiz.audio)} preload="auto" />}
      <video
        ref={video}
        className="drama-clip"
        src={asset(quiz.video)}
        poster={asset(quiz.image)}
        preload="metadata"
        playsInline
        hidden={stage !== 'video' && stage !== 'next'}
        aria-label={quiz.show + ' 대사 영상'}
        onPlaying={() => setPlaybackIssue(undefined)}
        onEnded={videoEnded}
        onError={() => setPlaybackIssue('media')}
      />
      {(stage === 'question' || stage === 'feedback') && (
        <img className="drama-image" src={asset(quiz.image)} alt={quiz.show + ' 장면'} />
      )}
      {stage === 'question' && (
        <>
          <div className="drama-gradient" />
          <div className="drama-number">
            {quiz.show}{' '}
            <span>{index + 1} / {questions.length}</span>
          </div>
          <form className="drama-caption drama-typed" onSubmit={submit}>
            <div className="drama-clock">
              <span>남은 시간</span>
              <progress aria-label="남은 시간" value={remaining} max={questionDurationMs} />
              <strong>{Math.ceil(remaining / 1_000)}초</strong>
            </div>
            {showHint && (
              <p className="drama-hint" role="status">
                초성 힌트 {quiz.blanks.map(initialHint).join(' / ')}
              </p>
            )}
            <p className="drama-line">
              {lineParts.map((text, n) => {
                const answer = quiz.blanks[n];
                const letters = answer ? Array.from(normalize(answer)).length : 0;
                return (
                  <Fragment key={n}>
                    {text}
                    {answer && (
                      <span className="drama-blank">
                        <span className="drama-letters" aria-hidden="true">
                          {answer.trim().split(/\s+/).map((word, i) => (
                            <span className="drama-word" key={i}>
                              {Array.from(normalize(word), (_, n) => <span key={n} />)}
                            </span>
                          ))}
                        </span>
                        <input
                          type="text"
                          aria-label={`빈칸 ${n + 1}`}
                          ref={(element) => { fields.current[n] = element; }}
                          value={draft[n]}
                          maxLength={answer.length}
                          autoComplete="off"
                          onCompositionStart={() => { composition.current = true; }}
                          onCompositionEnd={() => { composition.current = false; }}
                          onBlur={() => { composition.current = false; }}
                          onKeyDown={(event) => {
                            if (event.key !== 'Enter') return;
                            event.preventDefault();
                            if (composition.current || event.nativeEvent.isComposing ||
                                event.keyCode === 229 || event.repeat) return;
                            if (n < draft.length - 1) {
                              if (normalize(draft[n])) fields.current[n + 1]?.focus();
                            } else event.currentTarget.form?.requestSubmit();
                          }}
                          onChange={(event) => {
                            const input = event.currentTarget.value;
                            if (Array.from(input.replace(/\s/g, '')).length > letters) return;
                            setDraft((values) => values.map((value, i) => (i === n ? input : value)));
                          }}
                        />
                      </span>
                    )}
                  </Fragment>
                );
              })}
            </p>
            <div className="drama-result">
              <button type="submit" className="btn primary" disabled={draft.some((value) => !normalize(value))}>
                정답 제출
              </button>
            </div>
          </form>
        </>
      )}
      {stage === 'feedback' && result && (
        <div className={`drama-feedback ${result}`} role="status">
          <strong>{feedback[result]}</strong>
          <span className="drama-answer">
            {lineParts.map((text, n) => text + (quiz.blanks[n] ?? '')).join('')}
          </span>
        </div>
      )}
      {stage === 'next' && (
        <div className="drama-feedback drama-next" role="status">
          <strong>다음 문제</strong>
          <span>{countdown}초</span>
        </div>
      )}
      {stage === 'video' && (
        <button type="button" className="drama-skip" onClick={() => { skipStart.current ??= performance.now(); }}>
          Enter로 영상 건너뛰기
        </button>
      )}
      {stage === 'video' && playbackIssue && (
        <div className="drama-playback-action">
          {playbackIssue === 'autoplay' ? (
            <button type="button" className="btn primary" onClick={retryPlayback}>영상 재생</button>
          ) : (
            <>
              <p role="status">영상을 불러오지 못했어요.</p>
              <button type="button" className="btn primary" onClick={next}>
                계속하기
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export function Drama({
  audio,
  active,
  progress,
  change,
  finish,
}: {
  audio: AudioManager;
  active: boolean;
  progress: DramaProgress;
  change: Dispatch<SetStateAction<DramaProgress>>;
  finish: (answers: string[]) => void;
}) {
  const { index, stage, grades } = progress;
  const quiz = questions[index];
  const answers = grades.flatMap((result, i) => result === 'correct' ? [questions[i].blanks.join(' / ')] : []);
  const grade = useCallback((result: Result) => change((state) => {
    if (state.index !== index || state.stage !== 'question') return state;
    return { ...state, stage: 'feedback', grades: [...state.grades.slice(0, index), result] };
  }), [change, index]);
  const showVideo = useCallback(() => change((state) =>
    state.index === index && state.stage === 'feedback' ? { ...state, stage: 'video' } : state
  ), [change, index]);
  const next = useCallback(() => change((state) => {
    if (state.index !== index || (state.stage !== 'video' && state.stage !== 'next')) return state;
    return { ...state, index: index + 1, stage: index + 1 < questions.length ? 'question' : 'summary' };
  }), [change, index]);
  const videoEnded = useCallback(() => {
    if (index + 1 === questions.length) next();
    else change((state) => state.index === index && state.stage === 'video' ? { ...state, stage: 'next' } : state);
  }, [change, index, next]);

  useEffect(() => {
    audio.setDramaMode(stage !== 'summary');
  }, [audio, stage]);
  useEffect(() => () => audio.setDramaMode(false), [audio]);

  return (
    <div className="drama-room">
      <Background art="living" />
      <div className="drama-tv" style={box(layout.television)}>
        {quiz ? (
          <Round key={stage === 'question' ? `question-${index}` : index}
            index={index} active={active} audio={audio} stage={stage}
            result={grades[index]} grade={grade} showVideo={showVideo} videoEnded={videoEnded} next={next} />
        ) : (
          <div className="drama-clear">
            <h1>오늘도 본방 사수!</h1>
            <strong className="final-score">{answers.length} / {questions.length}점</strong>
            <p>{dramaVerdict(answers.length)}</p>
            <button className="btn primary" data-enter-next onClick={() => finish(answers)}>거실로 돌아가기</button>
          </div>
        )}
      </div>
    </div>
  );
}
