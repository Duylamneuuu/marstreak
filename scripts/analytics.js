import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

export function report(path, guild, date) {
  if (!path || !/^\d{17,20}$/.test(guild ?? '') || !/^\d{4}-\d\d-\d\d$/.test(date ?? '')
      || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)
    throw Error('Cần --db đường-dẫn --guild ID --date YYYY-MM-DD.');
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout=3000; BEGIN');
    const query = sql => db.prepare(sql).get(guild,date);
    const { checkins } = query('SELECT count(*) checkins FROM checkins WHERE guild_id=? AND checkin_day=?');
    const totals = query(`SELECT count(*) assigned, count(CASE WHEN done=3 THEN 1 END) completed FROM (
      SELECT count(completed_at) done FROM daily_quests WHERE guild_id=? AND day=? GROUP BY user_id HAVING count(*)=3
    )`);
    const activities = db.prepare(`SELECT kind, count(*) assigned, count(completed_at) completed
      FROM daily_quests WHERE guild_id=? AND day=? GROUP BY kind ORDER BY kind`).all(guild,date);
    const retention = db.prepare(`WITH first_day AS (
      SELECT user_id,min(checkin_day) first FROM checkins WHERE guild_id=? AND checkin_day<=? GROUP BY user_id
    ), offsets(n) AS (VALUES(1),(7),(30))
    SELECT n, count(f.user_id) cohort, count(c.user_id) returned FROM offsets
      LEFT JOIN first_day f ON f.first=date(?, '-'||n||' days')
      LEFT JOIN checkins c ON c.guild_id=? AND c.user_id=f.user_id AND c.checkin_day=?
      GROUP BY n ORDER BY n`).all(guild,date,date,guild,date);
    const streak7 = db.prepare(`SELECT count(*) active FROM (
      SELECT user_id FROM checkins WHERE guild_id=? AND checkin_day BETWEEN date(?,'-6 days') AND ?
      GROUP BY user_id HAVING count(*)=7
    )`).get(guild,date,date).active;
    const exchanges = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='quest_exchanges'").get()
      ? query('SELECT count(*) n FROM quest_exchanges WHERE guild_id=? AND day=?').n : null;
    return {date, checkins, ...totals, streak7, exchanges, activities, retention};
  } finally {
    db.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({options:{db:{type:'string'},guild:{type:'string'},date:{type:'string'}}});
    console.log(JSON.stringify(report(values.db, values.guild, values.date), null, 2));
  } catch {
    console.error('Kiểm tra bản sao SQLite và tham số --db đường-dẫn --guild ID --date YYYY-MM-DD.');
    process.exitCode = 1;
  }
}
