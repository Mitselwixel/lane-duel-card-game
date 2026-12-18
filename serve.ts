// Tiny static server for local play: `bun serve.ts` then open the printed URL.
// The game itself needs no server features — any static host works.
import { join, normalize } from 'node:path';

const root = join(import.meta.dir, 'game');
const port = Number(process.env.PORT || 4173);

Bun.serve({
  port,
  async fetch(req) {
    const path = normalize(new URL(req.url).pathname).replace(/^(\.\.[/\\])+/, '');
    const file = Bun.file(join(root, path === '/' ? 'index.html' : path));
    return (await file.exists()) ? new Response(file) : new Response('Not found', { status: 404 });
  },
});
console.log(`Emberfall Duel at http://localhost:${port}/`);
