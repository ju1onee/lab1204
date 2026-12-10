import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { friendPosts } from './src/game/data/story.ts';

const store = resolve(process.env.BACK_2016_FEED_FILE || '.local-data/timeline.json');
const endpoint = '/api/timeline';
const engagementEndpoint = endpoint + '/interactions';
const friends = new Set(friendPosts.map(({ id }) => id));
const photoLimit = 630_000;
const viewerPattern = /^[a-f0-9]{32}$/;
let writes = Promise.resolve();

function send(response, status, data) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.end(JSON.stringify(data));
}

async function readTimeline() {
  try {
    const saved = JSON.parse(await readFile(store, 'utf8'));
    return Array.isArray(saved) ? { posts: saved, interactions: {} } : saved;
  } catch (error) {
    if (error.code === 'ENOENT') return { posts: [], interactions: {} };
    throw error;
  }
}

async function readJson(request, limit) {
  const parts = [];
  let bytes = 0;
  try {
    for await (const part of request) {
      bytes += part.length;
      if (bytes > limit) return null;
      parts.push(part);
    }
    return JSON.parse(Buffer.concat(parts).toString('utf8'));
  } catch {
    return null;
  }
}

const clean = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

function newPost(input) {
  const name = clean(input?.name, 14);
  const text = clean(input?.text, 180);
  const photo = typeof input?.photo === 'string' ? input.photo : '';
  if (!name || !text || photo.length > photoLimit) return null;
  if (photo) {
    const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(photo);
    if (!match || Buffer.from(match[1], 'base64').subarray(0, 3).toString('hex') !== 'ffd8ff') return null;
  }
  return { id: randomUUID(), name, text, photo };
}

function save(change) {
  const updated = writes.then(async () => {
    const timeline = await readTimeline();
    const result = change(timeline);
    if (result === null) return null;
    const temporary = store + '.' + randomUUID() + '.tmp';
    await mkdir(dirname(store), { recursive: true });
    try {
      await writeFile(temporary, JSON.stringify(timeline), { flag: 'wx' });
      await rename(temporary, store);
    } catch (error) {
      await unlink(temporary).catch(() => {});
      throw error;
    }
    return result;
  });
  writes = updated.catch(() => {});
  return updated;
}

function summary({ likedBy, comments }, viewer) {
  return { likes: likedBy.length, liked: likedBy.includes(viewer), comments };
}

function react(timeline, id, viewer, change) {
  if (!friends.has(id) && !timeline.posts.some((post) => post.id === id)) return null;
  const activity = timeline.interactions[id] ??= { likedBy: [], comments: [] };
  if ('liked' in change) {
    const likes = new Set(activity.likedBy);
    if (change.liked) likes.add(viewer);
    else likes.delete(viewer);
    activity.likedBy = [...likes];
  } else {
    activity.comments = [...activity.comments, change.comment].slice(-50);
  }
  return summary(activity, viewer);
}

function timeline(server) {
  server.middlewares.use(async (request, response, next) => {
    const url = new URL(request.url || '/', 'http://localhost');
    if (url.pathname !== endpoint && url.pathname !== engagementEndpoint) return next();
    try {
      if (request.method === 'GET' && url.pathname === endpoint) {
        await writes;
        const timeline = await readTimeline();
        const posts = timeline.posts.slice(0, 12);
        const viewer = url.searchParams.get('viewer');
        if (!viewer || !viewerPattern.test(viewer)) return send(response, 200, posts);
        const ids = [...friends, ...posts.map((post) => post.id)];
        const interactions = Object.fromEntries(ids.map((id) => [
          id, summary(timeline.interactions[id] || { likedBy: [], comments: [] }, viewer),
        ]));
        return send(response, 200, { posts, interactions });
      }
      if (request.method !== 'POST') return send(response, 405, { error: '지원하지 않는 요청입니다.' });
      if (!request.headers['content-type']?.startsWith('application/json')) {
        return send(response, 415, { error: '지원하지 않는 데이터 형식입니다.' });
      }

      if (url.pathname === engagementEndpoint) {
        const input = await readJson(request, 4_000);
        const { id, viewer, liked } = input || {};
        const name = clean(input?.name, 14);
        const text = clean(input?.text, 90);
        if (typeof id !== 'string' || typeof viewer !== 'string' || !viewerPattern.test(viewer) ||
            (typeof liked !== 'boolean' && (!name || !text))) {
          return send(response, 400, { error: '좋아요 또는 댓글을 확인해 주세요.' });
        }
        const change = typeof liked === 'boolean' ? { liked } : { comment: { id: randomUUID(), name, text } };
        const result = await save((data) => react(data, id, viewer, change));
        return result ? send(response, 200, result) : send(response, 404, { error: '게시물을 찾지 못했어요.' });
      }

      const post = newPost(await readJson(request, photoLimit + 8_000));
      if (!post) return send(response, 400, { error: '글과 사진을 확인해 주세요.' });
      await save((data) => {
        data.posts = [post, ...data.posts].slice(0, 50);
        const retained = new Set([...friends, ...data.posts.map((item) => item.id)]);
        data.interactions = Object.fromEntries(
          Object.entries(data.interactions).filter(([id]) => retained.has(id)),
        );
        return post;
      });
      return send(response, 201, post);
    } catch (error) {
      server.config.logger.error('Timeline storage: ' + error.message);
      return send(response, 503, { error: '타임라인을 연결하지 못했어요.' });
    }
  });
}

export default defineConfig({
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local-data/**'] } },
  plugins: [{ name: 'back-to-2016-timeline', configureServer: timeline, configurePreviewServer: timeline }],
});
