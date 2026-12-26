// Offline, synthetic accounts and an in-memory database only.
import assert from 'node:assert/strict';
import { openCheckInStore } from '../src/checkins.js';
import { createQuestPool } from '../src/quest-pool.js';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const kinds = parseEnv(readFileSync(new URL('../.env.example', import.meta.url),'utf8')).LAB_QUEST_POOL;
const pool = createQuestPool(kinds.split(',').map(kind => ({
  kind, eligible: () => true, sourceBotId: kind.includes('-') ? 'source' : undefined,
})), kinds);
pool.validateGroups();
const db = openCheckInStore(':memory:');
const accounts = Number(process.argv[2] ?? 10000);
const days = Number(process.argv[3] ?? 7);
assert(Number.isInteger(accounts) && accounts > 0 && accounts <= 50000);
assert(Number.isInteger(days) && days > 0 && days <= 30);
const start = performance.now();
let voice = 0, repeated = 0, heavyVoice = 0, beginnerVoice = 0, external = 0;
for (let i = 0; i < accounts; i++) {
  const id = String(i);
  let visits = 0;
  for (let d = 0; d < days; d++) {
    const at = new Date(Date.UTC(2026, 10, d+1, 5));
    const day = db.currentDay(at);
    const check = db.recordCheckIn('lab',id,at);
    assert.equal(check.streak, d+1);
    const history = db.history('lab',id,day);
    const rows = db.questsAfterCheckIn('lab',id,at,pool.choices({}, history));
    const items = rows.map(q=>q.kind).sort();
    assert.equal(new Set(items).size,3);
    assert(!(items.includes('reply') && items.includes('chat')));
    const commands = items.filter(x=>x.includes('-')).length;
    assert(commands<=1);
    external+=commands;
    if(items.includes('voice')) { voice++; visits++; if(history.beginner) beginnerVoice++; }
    if(items.join()===history.yesterday.sort().join()) repeated++;
    assert.deepEqual(db.questsAfterCheckIn('lab',id,at,[]),rows);
    for(const k of items){
      const hit = () => k==='voice' ? db.addVoiceTime('lab',id,day,120000,120000,at)
        : db.completeQuest('lab',id,day,k,at);
      assert(hit());
      assert(!hit());
    }
  }
  if(visits>=5) heavyVoice++;
}
console.log({accounts,days,voice,beginnerVoice,external,repeated,heavyVoice,
  seconds:(performance.now()-start)/1000, rssMiB:Math.round(process.memoryUsage().rss/1048576)});
db.close();
