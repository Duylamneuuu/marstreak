import {randomInt} from 'node:crypto';

// Inclusion targets out of 100, not weights for three independent draws.
const normal = {chat:75,reaction:75,voice:30,commands:25,choice:55,quiz:40};
const starter = {chat:85,reaction:85,voice:20,commands:0,choice:65,quiz:45};

export function sampleGroups(groups, beginner) {
  const rates = beginner ? starter : normal;
  const keys = [...groups.keys()];
  if (beginner && keys.includes('commands') && keys.length>3) keys.splice(keys.indexOf('commands'),1);
  if (keys.length<=3) return keys;
  for (let i=keys.length-1;i>0;i--) {
    const j=randomInt(i+1);
    [keys[i],keys[j]]=[keys[j],keys[i]];
  }
  // Rebalance if some groups are missing or an optional one is enabled.
  const tickets = keys.map(k=>rates[k] ?? 40);
  let delta = 300 - tickets.reduce((a,b)=>a+b,0);
  for(let i=0;delta;i=(i+1)%keys.length) {
    const step = Math.sign(delta);
    if (tickets[i]+step > 100 || tickets[i]+step < 1) continue;
    tickets[i]+=step;
    delta-=step;
  }
  // Three points exactly 100 apart, each group occupies at most 100 slots.
  let cursor = randomInt(100);
  return keys.filter((key,i)=>{
    cursor-=tickets[i];
    if(cursor>=0) return false;
    cursor+=100;
    return true;
  });
}
