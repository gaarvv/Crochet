import { readFileSync } from 'node:fs';
import { createApp } from './app.js';
import { BUILD_DIR, CATALOG_FILE, DB_FILE } from './paths.js';
import { createSqliteStore } from './sqliteStore.js';

const port = process.env.PORT || 4000;
const app = createApp({
  store: createSqliteStore(DB_FILE),
  catalog: JSON.parse(readFileSync(CATALOG_FILE, 'utf8')),
  buildDir: BUILD_DIR,
});

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`crochet.designer is running on http://localhost:${port}`);
});
