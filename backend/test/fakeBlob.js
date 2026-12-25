// An in-memory stand-in for the parts of @vercel/blob that blobStore.js uses.
export function fakeBlob() {
  const files = new Map();
  return {
    async put(path, text, options) {
      if (options.access !== 'private') throw new Error('Customer data must be private');
      if (files.has(path) && !options.allowOverwrite) throw new Error('This blob already exists');
      files.set(path, text);
    },
    async get(path) {
      return files.has(path) ? { statusCode: 200, stream: new Response(files.get(path)).body } : null;
    },
    async del(path) {
      files.delete(path);
    },
    // Two per page, so the paging loop gets exercised.
    async list({ prefix, cursor = '0' }) {
      const matches = [...files.keys()].filter((path) => path.startsWith(prefix)).sort();
      const end = Number(cursor) + 2;
      return { blobs: matches.slice(Number(cursor), end).map((pathname) => ({ pathname })), hasMore: end < matches.length, cursor: String(end) };
    },
  };
}
