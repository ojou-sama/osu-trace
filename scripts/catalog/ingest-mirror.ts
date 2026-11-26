// Saves every set on the mirror.
// Usage: npm run catalog:mirror -- [page to start from]
import { client } from '../db.ts';
import { ingestMirror } from './mirror.ts';

await ingestMirror(Number(process.argv[2]) || 1);
await client.end();
