export const timelinePath = '/api/timeline';
export const interactionsPath = `${timelinePath}/interactions`;
export const sharedPostLimit = 5;
export const viewerPattern = /^[a-f0-9]{32}$/;
export const postBodyLimit = 638_000;
export const interactionBodyLimit = 4_000;

const fields = (input: unknown): Record<string, unknown> =>
  input && typeof input === 'object' ? input as Record<string, unknown> : {};

const clean = (value: unknown, limit: number) =>
  typeof value === 'string' ? value.trim().slice(0, limit) : '';

export function parsePost(value: unknown, id: string) {
  const input = fields(value);
  const name = clean(input.name, 14);
  const text = clean(input.text, 180);
  const photo = typeof input.photo === 'string' ? input.photo : '';
  if (!name || !text || photo.length > 630_000) return null;
  if (photo && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(photo)) return null;
  return { id, name, text, photo };
}

export function parseInteraction(value: unknown, commentId: string) {
  const { id, viewer, liked, name, text } = fields(value);
  if (typeof id !== 'string' || typeof viewer !== 'string' || !viewerPattern.test(viewer)) return null;
  if (typeof liked === 'boolean') return { id, viewer, change: { liked } };
  const author = clean(name, 14);
  const comment = clean(text, 90);
  if (!author || !comment) return null;
  return { id, viewer, change: { comment: { id: commentId, name: author, text: comment } } };
}
