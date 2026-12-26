import assert from 'node:assert/strict';
import {parseEnv} from 'node:util';
import {readFileSync} from 'node:fs';
import {createQuestPool} from '../src/quest-pool.js';

const sample = parseEnv(readFileSync(new URL('../.env.example',import.meta.url),'utf8'));
const kinds = [...sample.LAB_QUEST_POOL.split(','),'choice','quiz'];
const pool = createQuestPool(kinds.map(kind => ({
  kind, sourceBotId: kind.includes('-') ? 'app' : undefined, eligible: () => true,
})), kinds.join(','));
const group = k => k.includes('-') ? 'commands' : k === 'reply' ? 'chat' : k;
for (const beginner of [true,false]) {
  const expected = beginner
    ? {chat:85,reaction:85,voice:20,commands:0,choice:65,quiz:45}
    : {chat:75,reaction:75,voice:30,commands:25,choice:55,quiz:40};
  const counts = Object.fromEntries(Object.keys(expected).map(k => [k,0]));
  const draws = 50000;
  let yesterday = [];
  for (let i=0; i<draws; i++) {
    const selected = pool.choices({}, {beginner, yesterday});
    assert.equal(selected.length,3);
    assert.equal(new Set(selected.map(group)).size,3);
    for (const k of selected) counts[group(k)]++;
    yesterday = selected;
  }
  const rates = {};
  for (const [k,n] of Object.entries(counts)) {
    rates[k] = 100*n/draws;
    assert(Math.abs(rates[k]-expected[k]) < 2, k);
  }
  if (beginner) assert.equal(counts.commands,0);
  console.log({beginner,draws,rates});
}
