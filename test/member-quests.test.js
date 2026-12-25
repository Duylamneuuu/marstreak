import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ChannelType, MessageType} from 'discord.js';
import {memberQuests} from '../src/member-quests.js';
import {createQuestPool} from '../src/quest-pool.js';
import {openCheckInStore} from '../src/checkins.js';

const [chat,reply,forum] = memberQuests({guildId:'lab',chatId:'general',forumId:'forum'});
const m = {guildId:'lab',channelId:'general',author:{id:'a'},createdTimestamp:Date.now(),type:MessageType.Default};
test('chat accepts member events without content, reply requires a different human',()=>{
  assert.equal(chat.verify(m).userId,'a');
  assert.equal(reply.verify(m),null);
  const r={...m,type:MessageType.Reply,reference:{channelId:'general',messageId:'original'},target:{id:'b'}};
  assert.equal(reply.verify(r).userId,'a');
  for(const change of [{target:m.author},{target:{id:'b',bot:true}},{target:null},{reference:null}])
    assert.equal(reply.verify({...r,...change}),null);
  for(const change of [{guildId:'other'},{channelId:'other'},{webhookId:'hook'},{author:{id:'a',bot:true}},{system:true}]){
    assert.equal(chat.verify({...m,...change}),null);
    assert.equal(reply.verify({...r,...change}),null);
  }
});
test('forum requires accessible live thread and starter reaction only',()=>{
  const room={id:'post',type:ChannelType.PublicThread,parentId:'forum',permissionsFor:u=>({has:()=>u.ok})};
  const ctx={channels:new Map([['forum',{type:ChannelType.GuildForum}],['post',room]]),member:{ok:true},botMember:{ok:true}};
  assert.ok(forum.eligible(ctx));
  assert.ok(!forum.eligible({...ctx,member:{ok:false}}));
  const d={guild_id:'lab',member:{user:{id:'a'}},user_id:'a',channel_id:'post',message_id:'post'};
  const check=(change={},r=room)=>forum.verify({room:r,packet:{t:'MESSAGE_REACTION_ADD',d:{...d,...change}}},new Date());
  assert.equal(check().userId,'a');
  for(const change of [{user_id:'b'},{message_id:'reply'},{channel_id:'other'},{guild_id:'else'}]) assert.equal(check(change),null);
  for(const change of [{archived:true},{locked:true},{parentId:'other'}]) assert.equal(check({},{...room,...change}),null);
});
test('forum credit is scoped to assigned member and day, duplicate reactions do not count', t => {
  const db = openCheckInStore(':memory:');
  t.after(() => db.close());
  const pool = createQuestPool([chat, reply, forum], 'chat,reply,forum');
  const now = new Date('2026-12-25T12:00:00+07:00');
  const room = {id:'post', type:ChannelType.PublicThread, parentId:'forum'};
  const hit = (user, at = now, message = 'post') => pool.completeFromEvent(db, 'lab', 'forum', {
    room, packet: {t:'MESSAGE_REACTION_ADD', d:{
      guild_id:'lab', channel_id:'post', message_id:message, user_id:user, member:{user:{id:user}},
    }},
  }, at);
  assert.equal(hit('a'), null);
  const {day} = db.recordCheckIn('lab','a',now,['forum','chat','voice']);
  assert.equal(hit('b'), null);
  assert.equal(hit('a',now,'comment'), null);
  assert.equal(hit('a',new Date(+now+86400000)), null);
  assert.deepEqual(hit('a'), {userId:'a',day});
  assert.equal(hit('a'), null);
  assert.deepEqual(db.getQuests('lab','a',day).filter(q=>q.completed_at).map(q=>q.kind), ['forum']);
});

test('1000 draws keep three unique tasks, at most one command and no overlap',t=>{
  const kinds=['chat','reply','voice','reaction','forum','wheat-tarot','dyno-roll','zodiac-crystal'];
  const pool=createQuestPool(kinds.map(kind=>({kind,eligible:()=>true,sourceBotId:kind.includes('-')?'app':undefined})),kinds.join(','));
  const db=openCheckInStore(':memory:');
  t.after(()=>db.close());
  const at=new Date();
  for(let i=0;i<1000;i++){
    const a=db.recordCheckIn('g',String(i),at,pool.choices({})).quests;
    assert.equal(a.length,3);
    const k=a.map(q=>q.kind);
    assert.equal(new Set(k).size,3);
    assert.ok(k.filter(s=>s.includes('-')).length<=1);
    assert.ok(!(k.includes('chat')&&k.includes('reply')));
    assert.ok(!(k.includes('reaction')&&k.includes('forum')));
    assert.deepEqual(db.recordCheckIn('g',String(i),at,pool.choices({})).quests,a);
  }
});
