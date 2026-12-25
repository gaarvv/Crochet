import { fileURLToPath } from 'node:url';

const fromRoot = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

export const DB_FILE = process.env.DB_FILE || fromRoot('backend/data/shop.db');
export const CATALOG_FILE = fromRoot('frontend/src/Data/catalog.json');
export const BUILD_DIR = fromRoot('frontend/build');
