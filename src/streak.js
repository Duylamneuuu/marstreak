import { fileURLToPath } from 'node:url';

export async function streakReply({ count, days }, resetTime) {
  const today = days.at(-1).done;
  const goal = [3, 7, 14, 30].find(n => n > count) ?? (Math.floor(count / 30) + 1) * 30;
  const hint = today ? 'Hôm nay xong rồi, mai gặp lại nha!' : 'Dùng /checkin trước ' + resetTime + ' để ' + (count ? 'giữ chuỗi nhé!' : 'bắt đầu nhé!');
  const content = '**🔥 ' + count + ' ngày liên tiếp** · Mốc tiếp theo ' + goal + ' ngày\n' + hint;
  try {
    const { default: sharp } = await import('sharp');
    const asset = name => fileURLToPath(new URL('../assets/' + name + '.png', import.meta.url));
    const mascot = await sharp(asset(today ? 'quest-celebration-temp' : 'quest-guide-temp')).resize(255, 287, {fit:'contain', background:'#00000000'}).png().toBuffer();
    const svg = `<svg width="960" height="540" xmlns="http://www.w3.org/2000/svg">
      <rect x="22" y="31" width="916" height="492" rx="54" fill="#67351d"/>
      <rect x="22" y="21" width="916" height="492" rx="54" fill="#fff3d6" stroke="#b26a31" stroke-width="7"/>
      <g font-family="Be Vietnam Pro,Arial,sans-serif" font-weight="900" fill="#49301e">
      <path fill="#fc6323" d="M152 60 Q150 112 107 146 L101 111 Q26 199 94 254 C151 301 244 258 231 181 Q225 139 197 116 L191 151 Q196 97 152 60"/>
      <path fill="#ffd449" d="M154 164 C141 206 100 212 126 251 Q152 283 182 251 Q206 217 154 164"/>
      <text x="264" y="108" font-size="35" fill="#804321">CHUỖI ĐIỂM DANH</text>
      <text x="258" y="204" font-size="${Math.min(89, Math.floor(515 / (String(count).length + 4)))}" fill="#cd3515">${count} ngày</text>
      <text x="266" y="261" font-size="${goal >= 1000 ? 27 : 33}">Mốc tiếp theo · ${goal} ngày</text>
      <rect x="74" y="307" width="812" height="24" rx="12" fill="#e7d4af"/>
      ${count ? `<rect x="74" y="307" width="${812*count/goal}" height="24" rx="12" fill="#ef5a1e"/>` : ''}
      ${days.map(({day,done},i)=>`<g transform="translate(${118+121*i},397)" text-anchor="middle">
        <circle r="35" fill="${done?'#367239':'#fffaf0'}" stroke="${i===6?'#ef5a1e':done?'#367239':'#dbc59a'}" stroke-width="6"/>
        ${done ? '<path d="M-16 0L-5 11L17 -12" stroke="white" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle r="6" fill="#ad956e"/>'}
        <text y="77" font-size="29">${i===6?'Hôm nay':day.slice(5).split('-').reverse().join('/')}</text></g>`).join('')}
      </g></svg>`;
    const attachment = await sharp(asset('forest-poster-crop-temp')).resize(960,540).composite([
      { input:Buffer.from(svg) }, { input:mascot, left:650, top:22 },
    ]).png().toBuffer();
    return { content, files:[{ attachment, name:'streak.png', description: 'Ngày đã điểm danh trong 7 ngày qua: ' + (days.filter(d=>d.done).map(d=>d.day).join(', ') || 'chưa có') }] };
  } catch {
    return { content };
  }
}
