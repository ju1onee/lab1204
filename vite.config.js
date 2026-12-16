import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { friendPosts } from './src/game/data/story.ts';
import { interactionBodyLimit, interactionsPath, parseInteraction, parsePost, postBodyLimit, sharedPostLimit, timelinePath, viewerPattern } from './src/game/data/timeline.ts';

const store = resolve(process.env.BACK_2016_FEED_FILE || '.local-data/timeline.json');
const friends = new Set(friendPosts.map(({ id }) => id));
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
    if (url.pathname !== timelinePath && url.pathname !== interactionsPath) return next();
    try {
      if (request.method === 'GET' && url.pathname === timelinePath) {
        await writes;
        const timeline = await readTimeline();
        const posts = timeline.posts.slice(0, sharedPostLimit);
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

      if (url.pathname === interactionsPath) {
        const input = parseInteraction(await readJson(request, interactionBodyLimit), randomUUID());
        if (!input) return send(response, 400, { error: '좋아요 또는 댓글을 확인해 주세요.' });
        const { id, viewer, change } = input;
        const result = await save((data) => react(data, id, viewer, change));
        return result ? send(response, 200, result) : send(response, 404, { error: '게시물을 찾지 못했어요.' });
      }

      const post = parsePost(await readJson(request, postBodyLimit), randomUUID());
      if (!post) return send(response, 400, { error: '글과 사진을 확인해 주세요.' });
      await save((data) => {
        data.posts = [post, ...data.posts].slice(0, sharedPostLimit);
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
