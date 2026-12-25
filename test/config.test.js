import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { test } from 'node:test';
import { readConfig } from '../src/config.js';

const room = '100000000000000003';
const env = {
  DISCORD_TOKEN: 'test-only', DISCORD_APPLICATION_ID: '100000000000000001',
  DISCORD_GUILD_ID: '100000000000000002',
  LAB_QUEST_POOL: 'dyno-roll,zodiac-coinflip,asterie-astromeme',
  LAB_DYNO_ROLL_CHANNEL_ID: room, LAB_ZODIAC_QUEST_CHANNEL_ID: room, LAB_ASTERIE_QUEST_CHANNEL_ID: room,
};

test('template adds two chat quests when a chat channel is available', () => {
  const sample = parseEnv(readFileSync(new URL('../.env.example', import.meta.url), 'utf8'));
  const settings = {
    ...env, LAB_QUEST_POOL: undefined, LAB_VOICE_CHANNEL_IDS: room, LAB_CHAT_CHANNEL_ID: room,
    LAB_WHEAT_TAROT_CHANNEL_ID: room, LAB_WHEAT_COINFLIP_CHANNEL_ID: room, LAB_ZODIAC_LIKES_CHANNEL_ID: room,
  };
  const config = readConfig(settings);
  assert.equal(config.questKinds, sample.LAB_QUEST_POOL);
  assert.equal(new Set(config.questKinds.split(',')).size, 13);
  assert.equal(readConfig({...settings, LAB_CHAT_CHANNEL_ID:''}).questKinds.split(',').length,11);
  assert.equal(config.threadId, undefined);
  assert.throws(() => readConfig({ ...settings, LAB_ASTERIE_QUEST_CHANNEL_ID: '' }), /LAB_ASTERIE_QUEST_CHANNEL_ID/);
  const reduced = readConfig({ ...settings, LAB_QUEST_POOL: 'voice,reaction,wheat-tarot', LAB_ASTERIE_QUEST_CHANNEL_ID: '' });
  assert.equal(reduced.questKinds, 'voice,reaction,wheat-tarot');
});

test('external-only pool needs no Voice and retains valid config for disabled quests', () => {
  const config = readConfig({ ...env, LAB_WHEAT_TAROT_CHANNEL_ID: room });
  assert.deepEqual(config.voiceIds, []);
  assert.equal(config.wheatTarotChannel, room);
  assert.equal(config.asterieChannel, room);
});

test('quest DMs default to off and require an explicit true value', () => {
  assert.equal(readConfig(env).completionDm, false);
  assert.equal(readConfig({ ...env, QUEST_COMPLETION_DM: 'false' }).completionDm, false);
  assert.equal(readConfig({ ...env, QUEST_COMPLETION_DM: 'true' }).completionDm, true);
  assert.throws(() => readConfig({ ...env, QUEST_COMPLETION_DM: 'yes' }), /QUEST_COMPLETION_DM/);
});

test('missing enabled destination fails with its env key and disabled bad settings are ignored', () => {
  assert.throws(() => readConfig({ ...env, LAB_DYNO_ROLL_CHANNEL_ID: '' }), /LAB_DYNO_ROLL_CHANNEL_ID/);
  assert.throws(() => readConfig({ ...env, LAB_QUEST_POOL: 'wheat-tarot,wheat-coinflip,voice' }), /LAB_VOICE_CHANNEL_IDS/);
  const errors = [];
  const config = readConfig({ ...env, LAB_WHEAT_TAROT_CHANNEL_ID: 'invalid',
    LAB_VOICE_SECONDS: 'invalid', LAB_REACTION_MODE: 'target' }, message => errors.push(message));
  assert.equal(config.wheatTarotChannel, undefined);
  assert.equal(config.reactionUnavailable, true);
  assert.deepEqual(config.voiceIds, []);
  assert.equal(errors.length, 3);
});
