import { useEffect, useRef, useState } from 'react';
import { Background, PhoneControl } from '../components/common';
import { asset } from '../data/assets';
import { box, layout, WORLD_HEIGHT, WORLD_WIDTH } from '../data/layout';
import { friendPosts, reactions, suggestions } from '../data/story';
import { interactionsPath, sharedPostLimit, timelinePath, viewerPattern } from '../data/timeline';

export type Comment = { id?: string; name: string; text: string };
type Engagement = { likes: number; liked: boolean; comments: Comment[] };
type Reaction = { liked: boolean } | { text: string };
export type SocialRecord = {
  text: string; likes: number; comments: Comment[]; postedAt?: number; sharedId?: string;
  sharedPhoto?: string;
  privateActivity?: Engagement;
};
type TimelinePost = { id: string; name: string; text: string; photo: string };
type Timeline = { posts: TimelinePost[]; interactions: Record<string, Engagement> };
const noEngagement: Engagement = { likes: 0, liked: false, comments: [] };
const pagesTimelineOrigin = location.origin === 'https://ju1onee.github.io' && location.pathname.startsWith('/lab1204/')
  ? 'https://back-to-2016-timeline.2016-time-slip.workers.dev'
  : '';
const timelineOrigin = (import.meta.env.VITE_TIMELINE_API_ORIGIN || pagesTimelineOrigin).replace(/\/+$/, '');
const timelineUrl = timelineOrigin + timelinePath;
const interactionsUrl = timelineOrigin + interactionsPath;
let browserViewer = '';

function viewerId() {
  if (browserViewer) return browserViewer;
  const key = 'back-to-2016-timeline-viewer';
  browserViewer = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    (byte) => byte.toString(16).padStart(2, '0')).join('');
  try {
    const saved = localStorage.getItem(key);
    if (saved && viewerPattern.test(saved)) browserViewer = saved;
    else localStorage.setItem(key, browserViewer);
  } catch {
    // Keep a stable identifier for this game session if browser storage is disabled.
  }
  return browserViewer;
}
const commentStages = [
  { delay: 3_000, likes: 3, comment: reactions[0] },
  { delay: 7_000, likes: 8, comment: reactions[1] },
];

async function compactPhoto(photo: string) {
  if (!photo) return '';
  const image = new Image();
  image.src = photo;
  await image.decode();
  const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
  const frame = document.createElement('canvas');
  frame.width = Math.round(image.naturalWidth * scale);
  frame.height = Math.round(image.naturalHeight * scale);
  const context = frame.getContext('2d');
  if (!context) throw new Error('사진을 압축하지 못했어요.');
  context.drawImage(image, 0, 0, frame.width, frame.height);
  return frame.toDataURL('image/jpeg', 0.78);
}

function FeedPost({
  name,
  text,
  time,
  tone = 'rose',
  image,
  avatar = image,
  baseLikes = 0,
  baseComments = [],
  activity = noEngagement,
  interact,
}: {
  name: string;
  text: string;
  time: string;
  tone?: string;
  image?: string;
  avatar?: string;
  baseLikes?: number;
  baseComments?: Comment[];
  activity?: Engagement;
  interact: (reaction: Reaction) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);
  const comments = [...baseComments, ...activity.comments];
  const likes = baseLikes + activity.likes;

  async function react(reaction: Reaction) {
    if (sending.current) return;
    sending.current = true;
    setSaving(true);
    setError('');
    try {
      await interact(reaction);
      if ('text' in reaction) setReply('');
    } catch {
      setError('저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      sending.current = false;
      setSaving(false);
    }
  }
  return (
    <article className="feed-post">
      <header>
        {avatar ? (
          <img className="profile-img" src={avatar} alt="" />
        ) : (
          <span className={`feed-avatar ${tone}`} aria-hidden="true">
            {name.slice(-1)}
          </span>
        )}
        <div>
          <strong>{name}</strong>
          <small>{time} · 공개</small>
        </div>
      </header>
      <p>{text}</p>
      {image && <img className="post-photo" src={image} alt="첨부한 사진" />}
      {likes > 0 && (
        <div className="likes-count" aria-live="polite">
          ♥ {likes}
        </div>
      )}
      <div className="feed-actions">
        <button type="button" disabled={saving} aria-pressed={activity.liked} onClick={() => void react({ liked: !activity.liked })}>
          좋아요
        </button>
        <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          댓글 {comments.length || ''}
        </button>
      </div>
      {(open || comments.length > 0) && (
        <div className="feed-comments" aria-live="polite">
          {(open ? comments : comments.slice(-2)).map((item, index) => (
            <p key={item.id || index}>
              <strong>{item.name}</strong> {item.text}
            </p>
          ))}
          {open && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (reply.trim()) void react({ text: reply.trim() });
              }}
            >
              <input
                aria-label="댓글 입력"
                value={reply}
                maxLength={90}
                disabled={saving}
                onChange={(event) => setReply(event.target.value)}
              />
              <button type="submit" disabled={!reply.trim() || saving}>
                등록
              </button>
            </form>
          )}
        </div>
      )}
      {error && <small className="feed-error" role="status">{error}</small>}
    </article>
  );
}

export function Facebook({
  name,
  photo,
  post,
  update,
  finish,
}: {
  name: string;
  photo: string;
  post: SocialRecord;
  update: (patch: Partial<SocialRecord>) => void;
  finish: () => void;
}) {
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState('');
  const [attachPhoto, setAttachPhoto] = useState(false);
  const [viewer] = useState(viewerId);
  const [timeline, setTimeline] = useState<TimelinePost[]>([]);
  const [feedError, setFeedError] = useState(false);
  const [interactions, setInteractions] = useState<Record<string, Engagement>>({});
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const request = useRef<AbortController | undefined>(undefined);
  const updatedInteractions = useRef(new Set<string>());
  const feed = useRef<HTMLDivElement>(null);
  const updateRef = useRef(update);
  updateRef.current = update;

  useEffect(() => {
    if (!post.postedAt) return;
    const elapsed = Date.now() - post.postedAt;
    const timers = commentStages
      .filter((stage) => stage.likes > post.likes)
      .map(({ delay, likes }) =>
        window.setTimeout(() => {
          const comments = commentStages.filter((stage) => stage.likes <= likes).map((stage) => stage.comment);
          updateRef.current({ likes, comments });
        }, Math.max(0, delay - elapsed)),
      );
    return () => timers.forEach(clearTimeout);
  }, [post.postedAt, post.likes]);

  useEffect(() => {
    const load = new AbortController();
    void fetch(timelineUrl + '?viewer=' + viewer, { signal: load.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('뉴스피드를 불러오지 못했어요.');
        const records: Timeline = await response.json();
        if (load.signal.aborted) return;
        if (!Array.isArray(records.posts)) throw new Error('뉴스피드 형식이 올바르지 않아요.');
        setFeedError(false);
        setTimeline((current) => {
          const published = new Set(current.map(({ id }) => id));
          return [...current, ...records.posts.filter(({ id }) => !published.has(id))].slice(0, sharedPostLimit);
        });
        setInteractions((current) => ({
          ...records.interactions,
          ...Object.fromEntries(Object.entries(current).filter(([id]) => updatedInteractions.current.has(id))),
        }));
      })
      .catch(() => {
        if (!load.signal.aborted) setFeedError(true);
      });
    return () => {
      load.abort();
      request.current?.abort();
    };
  }, [viewer]);

  function engagement(id?: string) {
    return {
      activity: id ? interactions[id] : post.privateActivity,
      async interact(reaction: Reaction) {
        if (!id) {
          const current = post.privateActivity || noEngagement;
          const privateActivity = 'liked' in reaction
            ? { ...current, likes: Number(reaction.liked), liked: reaction.liked }
            : { ...current, comments: [...current.comments, { name, text: reaction.text }] };
          update({ privateActivity });
          return;
        }
        const response = await fetch(interactionsUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, viewer, name, ...reaction }),
        });
        if (!response.ok) throw new Error('반응 저장 실패');
        const activity: Engagement = await response.json();
        updatedInteractions.current.add(id);
        setInteractions((current) => ({ ...current, [id]: activity }));
      },
    };
  }

  function finishPost(text: string, shared?: TimelinePost) {
    update({
      text, likes: 0, comments: [], postedAt: Date.now(),
      sharedId: shared?.id, sharedPhoto: shared?.photo, privateActivity: undefined,
    });
    setAttachPhoto(false);
    setWriting(false);
    feed.current?.scrollTo(0, 0);
  }

  function publishLocally() {
    const text = draft.trim();
    if (text && !request.current) finishPost(text);
  }

  async function publishToTimeline() {
    const text = draft.trim();
    if (!text || request.current) return;
    const attempt = new AbortController();
    request.current = attempt;
    setPending(true);
    setNotice('');
    try {
      const attachment = attachPhoto ? await compactPhoto(photo) : '';
      if (attempt.signal.aborted) return;
      const response = await fetch(timelineUrl, {
        method: 'POST',
        signal: attempt.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, text, photo: attachment }),
      });
      if (!response.ok) throw new Error('게시 실패');
      const record = (await response.json()) as TimelinePost;
      if (!attempt.signal.aborted) {
        setTimeline((current) => [record, ...current.filter(({ id }) => id !== record.id)].slice(0, sharedPostLimit));
        finishPost(text, record);
      }
    } catch {
      if (!attempt.signal.aborted)
        setNotice('타임라인에 연결하지 못했어요. 다시 시도하거나 이번 플레이에만 남겨 보세요.');
    } finally {
      request.current = undefined;
      if (!attempt.signal.aborted) setPending(false);
    }
  }

  const [sourceX, sourceY, sourceWidth, sourceHeight] = layout.facebookIllustration;
  const [, , screenWidth, screenHeight] = layout.facebookScreen;
  const scaleX = screenWidth / sourceWidth;
  const scaleY = screenHeight / sourceHeight;

  return (
    <>
      <Background art="busPhone" />
      <div className="facebook-app-art" style={box(layout.facebookScreen)} aria-hidden="true">
        <img src={asset('facebook')} alt="" style={box([
          -sourceX * scaleX, -sourceY * scaleY, WORLD_WIDTH * scaleX, WORLD_HEIGHT * scaleY,
        ])} />
      </div>
      <div className="portrait-phone-feed">
        {post.text ? (
          <div className="portrait-phone-post" aria-hidden="true" style={box(layout.facebookPortraitPost)}>
            <strong>{name}</strong>
            <p>{post.text}</p>
            {photo && <img src={photo} alt="" />}
            <p>
              ♥ {post.likes} · 댓글 {post.comments.length}
            </p>
          </div>
        ) : (
          <PhoneControl
            rect={layout.facebookPortraitComposer}
            label="휴대폰 작성란 열기"
            hint={!writing}
            action={() => setWriting(true)}
          />
        )}
      </div>
      <div
        className={`facebook-phone ${post.text ? 'has-post' : ''}`}
        style={box(layout.facebookScreen)}
        aria-label="2016년 뉴스피드"
      >
        <header className="fb-illustrated">
          <div className="fb-header">
            <strong>facebook</strong>
            <span>뉴스피드</span>
          </div>
          {!post.text && (
            <button
              className="fb-compose"
              data-hint={!writing || undefined}
              style={box(layout.facebookComposer)}
              onClick={() => setWriting(true)}
            >
              <span>무슨 생각을 하고 계신가요?</span>
            </button>
          )}
        </header>
        <div className="fb-scroll" ref={feed}>
          {post.text && (
            <div className="new-post">
              <FeedPost
                name={name}
                text={post.text}
                time="방금 전"
                image={post.sharedId ? post.sharedPhoto : photo}
                baseLikes={post.likes}
                baseComments={post.comments}
                {...engagement(post.sharedId)}
              />
            </div>
          )}
          {friendPosts.map((friend, index) => (
            <FeedPost
              key={friend.id}
              {...friend}
              {...engagement(friend.id)}
              avatar={index < 2 ? asset(index === 0 ? 'style1' : 'style3') : undefined}
            />
          ))}
          {feedError && <p className="feed-error" role="status">공유 게시물을 불러오지 못했어요.</p>}
          {timeline.filter(({ id }) => id !== post.sharedId).map((record) => (
            <FeedPost
              key={record.id}
              name={record.name}
              text={record.text}
              image={record.photo || undefined}
              time="지난 플레이"
              {...engagement(record.id)}
            />
          ))}
        </div>
      </div>
      {writing && (
        <div className="compose-shade">
          <form
            className="compose paper"
            aria-label="게시글 작성"
            onSubmit={(event) => {
              event.preventDefault();
              void publishToTimeline();
            }}
          >
            <h2>게시글 작성</h2>
            <p className="compose-note">
              오늘 있었던 일을 한 줄 남겨 보세요. 타임라인에 게시한 내용은 다음 플레이어도 볼 수 있어요.
            </p>
            <textarea
              autoFocus
              maxLength={180}
              value={draft}
              aria-label="게시글 내용"
              placeholder="무슨 생각을 하고 계신가요?"
              disabled={pending}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className="suggestions">
              {suggestions.map((line) => (
                <button key={line} type="button" className="choice-chip" onClick={() => setDraft(line)}>
                  {line}
                </button>
              ))}
            </div>
            {photo && (
              <label className="attachment">
                <input type="checkbox" checked={attachPhoto} disabled={pending}
                  onChange={(event) => setAttachPhoto(event.target.checked)} />
                <img src={photo} alt="" /> 촬영 사진도 타임라인에 공개
              </label>
            )}
            {notice && (
              <p className="compose-error" role="status">
                {notice}
              </p>
            )}
            <div className="actions">
              <button className="btn" type="button" disabled={pending} onClick={() => {
                setAttachPhoto(false);
                setWriting(false);
              }}>
                취소
              </button>
              <button
                className="btn"
                type="button"
                disabled={!draft.trim() || pending}
                onClick={publishLocally}
              >
                이번 플레이에만 남기기
              </button>
              <button className="btn primary" type="submit" disabled={!draft.trim() || pending}>
                {pending ? '게시 중…' : '타임라인에 게시'}
              </button>
            </div>
          </form>
        </div>
      )}
      {post.text && !writing && (
        <div className="social-next actions">
          <button className="btn primary" onClick={finish}>
            계속하기
          </button>
        </div>
      )}
    </>
  );
}
