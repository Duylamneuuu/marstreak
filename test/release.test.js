import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {backup,DatabaseSync} from 'node:sqlite';
import {openCheckInStore} from '../src/checkins.js';
import {createQuestPool} from '../src/quest-pool.js';
import {memberQuests} from '../src/member-quests.js';
import {ChannelType} from 'discord.js';
import {report} from '../scripts/analytics.js';
import {renderQuestCard} from '../src/quest-visual.js';
import {questNames} from '../src/quest-names.js';

const at=new Date('2026-12-26T05:00:00Z');
const day='2026-12-26', guild='123456789123456789';
const base=['voice','reaction','chat'];
const defs=kinds=>createQuestPool(kinds.map(kind=>({kind,eligible:c=>kind!==c.blocked,sourceBotId:kind.includes('-')?'source':undefined})),kinds.join(','));
const scratch=t=>{
  const dir=mkdtempSync(resolve('test/.dc1-test-'));
  t.after(()=>rmSync(dir,{recursive:true}));
  return dir;
};

test('group validation, easier start, avoid yesterday, replacement respects permissions and other groups',()=>{
  assert.throws(()=>defs(['chat','reply','reaction']).validateGroups(),/3 nhóm/);
  const p=defs([...base,'reply','dyno-roll','zodiac-likes']);
  p.validateGroups();
  for(let i=0;i<100;i++){
    const first=p.choices({},{beginner:true});
    assert(first.includes('chat') && !first.includes('zodiac-likes'));
    const next=p.choices({},{yesterday:['chat','dyno-roll']});
    assert(next.includes('reply') && next.includes('zodiac-likes'));
    assert.equal(p.replacement({},base.map(kind=>({kind})),'voice'),'dyno-roll');
    assert.equal(p.replacement({blocked:'dyno-roll'},base.map(kind=>({kind})),'voice'),'zodiac-likes');
  }
  assert.equal(defs(base).replacement({},base.map(kind=>({kind})),'voice'),null);
});
test('Reply requires evidence of another participant and access',()=>{
  const [,reply]=memberQuests({guildId:guild,chatId:'chat'});
  const room={type:ChannelType.GuildText,permissionsFor:m=>({has:()=>m.ok})};
  const ctx={member:{ok:true},botMember:{ok:true},channels:new Map([['chat',room]])};
  assert(!reply.eligible(ctx));
  assert(reply.eligible({...ctx,canReply:true}));
  assert(!reply.eligible({...ctx,canReply:true,member:{ok:false}}));
});
test('one exchange, old events, completed and stale offers, competing writes, custom reset, backup and recovery',async t=>{
  const dir=scratch(t), path=resolve(dir,'data.sqlite'), copy=resolve(dir,'backup.sqlite');
  const db=openCheckInStore(path,'04:30');
  const keys=[guild,'user',day];
  const later=new Date(+at+3000);
  const swap=(kind,fn=()=>'dyno-roll',date=later)=>db.exchange(...keys,kind,fn,()=>date);
  try {
    assert(!swap('voice'));
    db.recordCheckIn(guild,'user',at,base);
    db.addVoiceTime(...keys,5000,120000,at);
    assert(db.completeQuest(...keys,'chat',at));
    assert(!swap('chat'));
    assert(!swap('unknown'));
    assert(!swap('reaction',()=>null));
    assert(!swap('reaction',()=>'voice'));
    assert(!swap('reaction',()=>'reply',new Date('2026-12-27T04:30:00+07:00')));
    assert(!db.exchanged(...keys));
    assert(swap('reaction'));
    const other=openCheckInStore(path,'04:30');
    try {
      assert(!other.exchange(...keys,'voice',()=>'reaction',()=>later));
    } finally { other.close(); }
    assert(!db.completeQuest(...keys,'reaction',later));
    assert(!db.completeQuest(...keys,'dyno-roll',later,at));
    assert(db.completeQuest(...keys,'dyno-roll',later));
    assert(!db.exchanged(guild,'another',day));
    assert(!db.exchanged(guild,'user','2026-12-27'));
    const source=new DatabaseSync(path,{readOnly:true});
    try {await backup(source,copy);} finally {source.close();}
  } finally {db.close();}
  const restored=resolve(dir,'restored.sqlite');
  copyFileSync(copy,restored);
  const reopened=openCheckInStore(restored,'04:30');
  try {
    assert(reopened.exchanged(...keys));
    const rows=reopened.getQuests(...keys);
    assert.equal(rows.filter(q=>q.completed_at).length,2);
    assert.equal(rows.find(q=>q.kind==='voice').voice_ms,5000);
    assert.equal(reopened.recordCheckIn(guild,'user',later,base).created,false);
    assert.deepEqual(reopened.getQuests(...keys),rows);
  } finally {reopened.close();}
});
test('read-only report isolates server and exact-day cohorts without identifiers',t=>{
  const file=resolve(scratch(t),'qa.sqlite');
  const db=openCheckInStore(file);
  try {
    for(const n of [1,7,30]){
      db.recordCheckIn(guild,'secret'+n,new Date(+at-n*86400000));
      if(n!==7) db.recordCheckIn(guild,'secret'+n,at,base);
    }
    for(let d=0;d<7;d++) db.recordCheckIn('123456789123456788','weekly',new Date(+at-d*86400000));
    db.recordCheckIn('other','secret',at,base);
    db.recordCheckIn(guild,'waiting',at);
    for(const kind of base) db.completeQuest(guild,'secret1',day,kind,at);
  } finally {db.close();}
  const bytes=readFileSync(file);
  const result=report(file,guild,day);
  assert.deepEqual(readFileSync(file),bytes);
  assert.equal(report(file,'123456789123456788',day).streak7,1);
  assert.equal(result.streak7,0);
  assert.equal(result.checkins,3);
  assert.equal(result.assigned,2);
  assert.equal(result.completed,1);
  assert.deepEqual(result.retention.map(r=>[r.cohort,r.returned]),[[1,1],[1,0],[1,1]]);
  assert.equal(result.activities.length,3);
  assert(!JSON.stringify(result).includes('secret'));
  assert.throws(()=>report(file,guild,'2026-02-30'));
});
test('concurrent identical cards share work, excess unique renders fall back to text',async()=>{
  const cards=Object.keys(questNames).map(k=>[k,'chat','voice'].map(kind=>({kind})));
  const results=await Promise.all([cards[0],...cards].map(c=>renderQuestCard(c,120)));
  assert.equal(results[0],results[1]);
  assert(results.includes(null));
  assert(Buffer.isBuffer(await renderQuestCard(cards.at(-1),120)));
});

test('a full Voice room is not offered to another member',async ()=>{
  const {createNativeQuests}=await import('../src/native-quests.js');
  const [voice]=createNativeQuests({voiceSeconds:120,voiceIds:['v']});
  const room={type:ChannelType.GuildVoice,full:true,members:new Map(),permissionsFor:()=>({has:()=>true})};
  const ctx={channels:new Map([['v',room]]),member:{id:'me'},botMember:{}};
  assert.equal(voice.eligible(ctx),false);
  room.members.set('me',{});
  assert.equal(voice.eligible(ctx),true);
});
test('starter policy depends on distinct earlier dates even across gaps and a restart',t=>{
  const path=resolve(scratch(t),'db.sqlite');
  const db=openCheckInStore(path);
  try {
    for(const days of [8,3,3]) db.recordCheckIn(guild,'a',new Date(+at-days*86400000),base);
    assert(db.history(guild,'a',day).beginner);
    db.recordCheckIn(guild,'a',new Date(+at-86400000),base);
  } finally {db.close();}
  const second=openCheckInStore(path);
  try {
    assert.equal(second.history(guild,'a',day).beginner,false);
    assert.deepEqual(second.history(guild,'a',day).yesterday.sort(),[...base].sort());
    assert(second.history(guild,'b',day).beginner);
    assert(second.history('other','a',day).beginner);
  } finally {second.close();}
});
test('default setup example agrees with shipped pool and all required IDs',async()=>{
  const {parseEnv}=await import('node:util');
  const {readConfig}=await import('../src/config.js');
  const example=parseEnv(readFileSync('.env.example','utf8'));
  const doc=readFileSync('docs/SETUP.md','utf8').split('```dotenv')[1].split('```')[0];
  const settings=parseEnv(doc);
  assert.equal(settings.LAB_QUEST_POOL,example.LAB_QUEST_POOL);
  for(const [name,value] of Object.entries(settings)) if(value.startsWith('ID_')) settings[name]=guild;
  assert.equal(readConfig(settings).chatId,guild);
});
