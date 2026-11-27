// Daily job: removes old games, then adds newly ranked sets.
import { deleteOldGames } from '../cleanup.ts';
import { client } from '../db.ts';
import { lookupMissing } from './lookup.ts';
import { ingestNewSets } from './mirror.ts';

// First, so a failed lookup cannot stop it.
await deleteOldGames();
await ingestNewSets();
await lookupMissing();
await client.end();
