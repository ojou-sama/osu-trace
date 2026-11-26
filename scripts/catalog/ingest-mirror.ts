// Saves every set on the mirror.
import { client } from '../db.ts';
import { ingestMirror } from './mirror.ts';

await ingestMirror();
await client.end();
