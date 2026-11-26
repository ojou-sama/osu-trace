// Daily job: adds newly ranked sets.
import { client } from '../db.ts';
import { lookupMissing } from './lookup.ts';
import { ingestMirror } from './mirror.ts';

await ingestMirror(true);
await lookupMissing();
await client.end();
