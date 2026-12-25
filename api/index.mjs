// Vercel's entry point: every /api request lands here (see vercel.json).
// Locally, backend/src/server.js does this job instead.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createApp } from '../backend/src/app.js';
import { createBlobStore } from '../backend/src/blobStore.js';

const catalog = JSON.parse(readFileSync(join(process.cwd(), 'frontend/src/Data/catalog.json'), 'utf8'));
const app = createApp({ store: createBlobStore(), catalog });
// Vercel is always exactly one proxy in front, so rate limits see the visitor.
app.set('trust proxy', 1);

export default app;
