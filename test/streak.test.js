import test from 'node:test';
import assert from 'node:assert/strict';
import { openCheckInStore } from '../src/checkins.js';
import { createDailyInteractionHandler } from '../src/daily-interaction.js';
import { MessageFlags } from 'discord.js';

test('streak survives until reset, counts beyond seven and isolates members', t => {
  const store = openCheckInStore(':memory:', '04:00');
  t.after(()=>store.close());
  for (let i=1;i<=9;i++) store.recordCheckIn('g','u',new Date(Date.UTC(2026,0,i)));
  const now = new Date('2026-01-11T03:59:59+07:00');
  const s = store.getStreak('g','u',now);
  assert.equal(s.count,9);
  assert.equal(s.days.filter(d=>d.done).length,6);
  assert.equal(store.getStreak('g','v',now).count,0);
  assert.equal(store.getStreak('g','u',new Date(+now+1000)).count,0);
});

test('streak button and command show private card without changing attendance or quests', async t => {
  const store = openCheckInStore(':memory:');
  t.after(()=>store.close());
  const handle = createDailyInteractionHandler({store, config:{guildId:'g',resetTime:'00:00'}});
  for (const button of [true,false]) {
    await handle({ guildId:'g',user:{id:'u'},isButton:()=>button,isChatInputCommand:()=>!button,
      commandName:'streak', customId:'dc1:streak',
      deferReply:async o=>assert.equal(o.flags,MessageFlags.Ephemeral),
      editReply:async r=>assert.ok(r.files[0].attachment.length>1000) });
    assert.equal(store.getStreak('g','u').count,0);
    assert.deepEqual(store.getQuests('g','u',store.currentDay()),[]);
  }
});
