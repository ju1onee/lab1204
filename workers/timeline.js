import { friendPosts } from '../src/game/data/story.ts';
import {
  interactionBodyLimit, interactionsPath, parseInteraction, parsePost, postBodyLimit, sharedPostLimit, timelinePath, viewerPattern,
} from '../src/game/data/timeline.ts';

const friendIds = new Set(friendPosts.map(({ id }) => id));

function response(status, data, origin) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  });
  if (origin) headers.set('Access-Control-Allow-Origin', origin);
  if (status === 204) {
    headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    return new Response(null, { status, headers });
  }
  return new Response(JSON.stringify(data), { status, headers });
}

async function readJson(request, limit) {
  if (!request.body || Number(request.headers.get('Content-Length')) > limit) return null;
  const body = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let json = '';
  try {
    while (true) {
      const { done, value } = await body.read();
      if (done) return JSON.parse(json + decoder.decode());
      size += value.byteLength;
      if (size > limit) {
        await body.cancel();
        return null;
      }
      json += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    body.releaseLock();
  }
}

function activityQueries(db, ids, viewer) {
  const placeholders = ids.map(() => '?').join(', ');
  return [
    db.prepare(`SELECT post_id, COUNT(*) AS likes, MAX(viewer = ?) AS liked
      FROM timeline_likes WHERE post_id IN (${placeholders}) GROUP BY post_id`).bind(viewer, ...ids),
    db.prepare(`SELECT post_id, id, name, text FROM timeline_comments
      WHERE post_id IN (${placeholders}) ORDER BY seq`).bind(...ids),
  ];
}

function activityByPost(ids, likes, comments) {
  const activity = Object.fromEntries(ids.map(id => [id, { likes: 0, liked: false, comments: [] }]));
  for (const row of likes.results) {
    activity[row.post_id].likes = row.likes;
    activity[row.post_id].liked = Boolean(row.liked);
  }
  for (const { post_id, id, name, text } of comments.results) activity[post_id].comments.push({ id, name, text });
  return activity;
}

async function listTimeline(db, viewer) {
  const { results: posts } = await db.prepare(
    'SELECT id, name, text, photo FROM timeline_posts WHERE shared = 1 ORDER BY seq DESC LIMIT ?',
  ).bind(sharedPostLimit).all();
  if (!viewer || !viewerPattern.test(viewer)) return posts;
  const ids = [...friendIds, ...posts.map(post => post.id)];
  const [likes, comments] = await db.batch(activityQueries(db, ids, viewer));
  return { posts, interactions: activityByPost(ids, likes, comments) };
}

async function publish(db, post) {
  await db.batch([
    db.prepare('INSERT INTO timeline_posts (id, shared, name, text, photo) VALUES (?, 1, ?, ?, ?)')
      .bind(post.id, post.name, post.text, post.photo),
    db.prepare(`DELETE FROM timeline_posts WHERE shared = 1 AND seq NOT IN
      (SELECT seq FROM timeline_posts WHERE shared = 1 ORDER BY seq DESC LIMIT ?)`).bind(sharedPostLimit),
  ]);
}

async function interact(db, { id, viewer, change }) {
  const commands = [];
  if (friendIds.has(id)) commands.push(db.prepare('INSERT OR IGNORE INTO timeline_posts (id) VALUES (?)').bind(id));
  if ('liked' in change) {
    commands.push(change.liked
      ? db.prepare('INSERT OR IGNORE INTO timeline_likes (post_id, viewer) SELECT id, ? FROM timeline_posts WHERE id = ?').bind(viewer, id)
      : db.prepare('DELETE FROM timeline_likes WHERE post_id = ? AND viewer = ?').bind(id, viewer));
  } else {
    const comment = change.comment;
    commands.push(
      db.prepare(`INSERT INTO timeline_comments (post_id, id, name, text)
        SELECT id, ?, ?, ? FROM timeline_posts WHERE id = ?`).bind(comment.id, comment.name, comment.text, id),
      db.prepare(`DELETE FROM timeline_comments WHERE post_id = ? AND seq NOT IN
        (SELECT seq FROM timeline_comments WHERE post_id = ? ORDER BY seq DESC LIMIT 50)`).bind(id, id),
    );
  }
  commands.push(db.prepare('SELECT id FROM timeline_posts WHERE id = ?').bind(id), ...activityQueries(db, [id], viewer));
  const [post, likes, comments] = (await db.batch(commands)).slice(-3);
  return post.results.length ? activityByPost([id], likes, comments)[id] : null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    if (url.pathname !== timelinePath && url.pathname !== interactionsPath) return response(404, null);
    if ((origin || request.method !== 'GET') && origin !== env.GAME_ORIGIN) {
      return response(403, { error: '게임 화면에서 타임라인을 열어 주세요.' });
    }
    if (request.method === 'OPTIONS') return response(204, null, origin);

    try {
      const db = env.TIMELINE_DB;
      if (request.method === 'GET' && url.pathname === timelinePath) {
        return response(200, await listTimeline(db, url.searchParams.get('viewer')), origin);
      }
      if (request.method !== 'POST') return response(405, { error: '지원하지 않는 요청입니다.' }, origin);
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
        return response(415, { error: '지원하지 않는 데이터 형식입니다.' }, origin);
      }
      if (url.pathname === interactionsPath) {
        const reaction = parseInteraction(await readJson(request, interactionBodyLimit), crypto.randomUUID());
        if (!reaction) return response(400, { error: '좋아요 또는 댓글을 확인해 주세요.' }, origin);
        const activity = await interact(db, reaction);
        return activity ? response(200, activity, origin) : response(404, { error: '게시물을 찾지 못했어요.' }, origin);
      }
      const post = parsePost(await readJson(request, postBodyLimit), crypto.randomUUID());
      if (!post) return response(400, { error: '글과 사진을 확인해 주세요.' }, origin);
      await publish(db, post);
      return response(201, post, origin);
    } catch (error) {
      console.error('Timeline database:', error.message);
      return response(503, { error: '타임라인을 연결하지 못했어요.' }, origin);
    }
  },
};
