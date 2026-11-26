// Daily job: adds newly ranked sets.
import { client } from '../db.ts';
import { lookupMissing } from './lookup.ts';
import { ingestNewSets } from './mirror.ts';

await ingestNewSets();
await lookupMissing();
await client.end();
