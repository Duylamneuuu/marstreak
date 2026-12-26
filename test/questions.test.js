import test from 'node:test';
import assert from 'node:assert/strict';
import {MessageFlags} from 'discord.js';
import {openCheckInStore} from '../src/checkins.js';
import {createDailyInteractionHandler} from '../src/daily-interaction.js';
import {readConfig} from '../src/config.js';
import {createQuestPool} from '../src/quest-pool.js';
import {choices,quizzes} from '../src/question-bank.js';
import {questionQuests, dailyQuestion, questionRow} from '../src/questions.js';
import {makeQuestBoard} from '../src/quest-reply.js';

const day='2026-12-26', now=Date.parse(day+'T03:00:00Z');
const kinds=['choice','quiz','reaction'];
const pool=createQuestPool([...questionQuests,{kind:'reaction',eligible:()=>true,instruction:()=> 'Thả emoji.'}],kinds.join(','));
test('trial opt-in requires separate database, server confirmation and three native groups',()=>{
  const env={DISCORD_APPLICATION_ID:'123456789123456789',DISCORD_GUILD_ID:'123456789123456780',DISCORD_TOKEN:'test',
    LAB_QUEST_POOL:kinds.join(',')};
  assert.throws(()=>readConfig(env),/LAB_QUESTION_TRIAL/);
  env.LAB_QUESTION_TRIAL='true';
  env.LAB_TRIAL_GUILD_ID=env.DISCORD_GUILD_ID;
  assert.throws(()=>readConfig({...env,CHECKIN_DB_PATH:'data/checkins.sqlite'}));
  env.CHECKIN_DB_PATH='data/trial-test.sqlite';
  assert(readConfig(env).questions);
  assert.throws(()=>readConfig({...env,LAB_TRIAL_GUILD_ID:'other'}));
  const incomplete=createQuestPool([...questionQuests,{kind:'bot',sourceBotId:'x'}],'choice,quiz,bot');
  assert.throws(()=>incomplete.validateGroups());
  pool.validateGroups();
});

test('100 original prompts, stable 50-day rotation, unambiguous buttons and answer positions',()=>{
  assert.equal(new Set([...choices,...quizzes].map(row=>row[0])).size,100);
  for(const kind of kinds.slice(0,2)){
    const seen=new Set(), positions=new Set();
    for(let i=0;i<50;i++){
      const d=new Date(now+i*86400000).toISOString().slice(0,10);
      const q=dailyQuestion(kind,d);
      assert.deepEqual(q,dailyQuestion(kind,d));
      assert.equal(new Set(q.options).size,kind==='choice'?2:3);
      assert(q.options.every(s=>s.length>0 && s.length<=80));
      seen.add(q.index);
      if(kind==='quiz'){
        assert.equal(q.options[q.correct],quizzes[q.index][1]);
        assert(q.explanation.length>15);
        positions.add(q.correct);
      }
    }
    assert.equal(seen.size,50);
    if(kind==='quiz') assert.equal(positions.size,3);
  }
});

function setup(t){
  t.mock.timers.enable({apis:['Date'],now});
  const store=openCheckInStore(':memory:');
  t.after(()=>store.close());
  for(const user of ['a','b'])store.recordCheckIn('g',user,new Date(now),kinds);
  const events=[];
  const handler=createDailyInteractionHandler({config:{questions:true,guildId:'g'},store,pool,isOnline:()=>true,
    notify:(...args)=>{events.push(args)}});
  const click=async (customId,id='a',stamp=Date.now(),guildId='g')=>{
    let result;
    await handler({customId,isButton:()=>true,createdTimestamp:stamp,guildId,user:{id},reply:r=>{result=r}});
    if(result) assert.equal(result.flags,MessageFlags.Ephemeral);
    return result;
  };
  const rows=()=>store.getQuests('g','a',day);
  const start=kind=>questionRow(rows(),day,'a').toJSON().components.find(c=>c.custom_id.includes(':'+kind+':')).custom_id;
  return {store,click,start,events,rows};
}
test('private board gives distinct controls, no progress for opening or a wrong answer, retry and duplicate',async t=>{
  const {store,rows,click,start,events}=setup(t);
  const board=await makeQuestBoard(rows(),{owner:'a',day,pool,resetTime:'00:00',swapDay:day,voiceSeconds:120});
  assert.equal(board.components.length,3);
  assert.equal(board.components[0].toJSON().components.length,2);
  const id=start('quiz');
  const q=dailyQuestion('quiz',day);
  const buttons=(await click(id)).components[0].toJSON().components;
  assert.equal(buttons.length,3);
  const hit=buttons[q.correct].custom_id;
  assert.match((await click(buttons[(q.correct+1)%3].custom_id)).content,/Chưa đúng/);
  assert.equal(events.length,0);
  assert.match((await click(hit)).content,/1\/3/);
  await click(hit);
  assert.equal(events.length,1);
  assert(store.completeQuest('g','a',day,'reaction',new Date()));
  const choice=(await click(start('choice'))).components[0].toJSON().components;
  assert.match((await click(choice[1].custom_id)).content,/3\/3/);
  await click(choice[0].custom_id);
  assert.equal(events.length,2);
  assert.equal(questionRow(rows(),day,'a'),null);
  assert.equal(store.getStreak('g','a').count,1);
  assert(!store.getQuests('g','b',day).some(q=>q.completed_at));
});
test('wrong member, server, date, pre-assignment, stale selection and replaced task never credit',async t=>{
  const {click,rows,start,store,events}=setup(t);
  const button=(await click(start('choice'))).components[0].toJSON().components[0].custom_id;
  await click(button,'b');
  await click(button,'a',now-1);
  await click(button,'a',now,'other');
  await click(button+'0');
  await click(button.replace(day,'2026-12-25'));
  await click(button.replace(/:\d+:0$/,':999:0'));
  assert(store.exchange('g','a',day,'choice',()=> 'chat'));
  await click(button);
  t.mock.timers.setTime(now+86400000);
  await click(start('quiz'),'a',now);
  assert(!rows().some(q=>q.completed_at));
  assert(!store.getQuests('g','b',day).some(q=>q.completed_at));
  assert.equal(events.length,0);
});
test('beginners never get a command, even via exchange or with missing groups',()=>{
  const mix=createQuestPool([...questionQuests,{kind:'chat',eligible:ctx=>ctx.canChat},
    {kind:'wheat-tarot',sourceBotId:'wheat',eligible:()=>true}],'choice,quiz,chat,wheat-tarot');
  const initial=mix.choices({canChat:true},{beginner:true});
  assert.deepEqual(initial.sort(),['chat','choice','quiz']);
  assert.equal(mix.choices({canChat:false},{beginner:true}).length,2);
  assert.equal(mix.replacement({canChat:true},initial.map(kind=>({kind})),'quiz',{beginner:true}),null);
  assert.equal(mix.replacement({canChat:true},initial.map(kind=>({kind})),'quiz',{beginner:false}),'wheat-tarot');
});

test('mixed pool preserves each day across reopens and removes the starter restriction on day four', t => {
  const store = openCheckInStore(':memory:');
  t.after(() => store.close());
  const defs = [...questionQuests,
    ...['chat','reply','reaction','voice'].map(kind => ({kind, eligible: () => true})),
    ...['bot-a','bot-b'].map(kind => ({kind, sourceBotId: kind, eligible: () => true}))];
  const mixed = createQuestPool(defs, defs.map(d => d.kind).join(','));
  mixed.validateGroups();
  for (let n = 0; n < 60; n++) {
    const at = new Date(now + n * 86400000);
    const {day: date, streak} = store.recordCheckIn('g','a',at);
    assert.equal(streak, n + 1);
    const history = store.history('g','a',date);
    assert.equal(history.beginner, n < 3);
    const draw = () => mixed.choices({}, history);
    const rows = store.questsAfterCheckIn('g','a',at,draw());
    const types = rows.map(q => q.kind);
    assert.equal(rows.length, 3);
    assert.equal(new Set(types).size, 3);
    assert(!types.includes('chat') || !types.includes('reply'));
    assert(types.filter(k => k.startsWith('bot-')).length <= (n < 3 ? 0 : 1));
    assert.deepEqual(store.questsAfterCheckIn('g','a',at,draw()), rows);
    assert.equal(store.history('g','b',date).beginner, true);
  }
});

test('an ineligible starter set keeps attendance and waits for three available groups', t => {
  const store = openCheckInStore(':memory:');
  t.after(() => store.close());
  const at = new Date(now);
  const {day: date} = store.recordCheckIn('g','a',at);
  assert.deepEqual(store.questsAfterCheckIn('g','a',at,['choice','quiz']), []);
  assert(store.hasCheckIn('g','a',date));
  assert.equal(store.questsAfterCheckIn('g','a',at,kinds).length,3);
  assert.equal(store.getStreak('g','a',at).count,1);
});
