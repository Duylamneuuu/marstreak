import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import { choices, quizzes } from './question-bank.js';
import { questNames } from './quest-names.js';

const kinds = ['choice', 'quiz'];
export const questionQuests = kinds.map(kind => ({
  kind, name: questNames[kind].name, eligible: () => true,
  instruction: () => kind === 'choice'
    ? 'Bấm **Chọn hôm nay** dưới bảng rồi chọn điều bạn thích. Không có đáp án sai.'
    : 'Bấm **Đố vui Marketing** dưới bảng, chọn một đáp án. Bạn có thể thử lại.',
}));

export function dailyQuestion(kind, day) {
  const d = Date.parse(day + 'T00:00:00Z') / 86400000;
  const quiz = kind === 'quiz';
  const bank = quiz ? quizzes : choices;
  const index = (d * (quiz ? 17 : 13)) % bank.length;
  const [text, ...options] = bank[index];
  const explanation = quiz ? options.pop() : null;
  const correct = quiz ? d % options.length : null;
  if (quiz) options.splice(correct, 0, options.shift());
  return { text, options, correct, explanation, index };
}

const prefix = 'dc1:q1:';
const button = (id, label) => new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(ButtonStyle.Primary);
export function questionRow(rows, day, owner) {
  if (!day || !owner) return null;
  const buttons = rows.filter(q => kinds.includes(q.kind) && !q.completed_at)
    .map(q => button([prefix + q.kind, day, owner].join(':'), questNames[q.kind].name));
  return buttons.length ? new ActionRowBuilder().addComponents(buttons) : null;
}

export function isQuestion(i) {
  return i.isButton() && i.customId?.startsWith(prefix);
}

export async function handleQuestion(i, {store, config, isOnline, notify}) {
  const reply = (content, components = []) => i.reply({content, components, flags: MessageFlags.Ephemeral});
  const [, , kind, day, user, index, selected, ...extra] = i.customId.split(':');
  const guild = config.guildId;
  if (!isOnline()) return reply('Wủy đang nối lại mạng. Thử lại sau một chút nha.');
  const at = new Date(i.createdTimestamp);
  if (guild !== i.guildId || !kinds.includes(kind) || user !== i.user.id || extra.length ||
      !Number.isFinite(+at) || day !== store.currentDay() || day !== store.currentDay(at)) {
    return reply('Bảng này không còn dùng được. Mở /quests để xem bảng của bạn hôm nay.');
  }
  const rows = store.getQuests(guild,user,day);
  const assignment = rows.find(q => q.kind === kind);
  if (!assignment || rows.length !== 3) return reply('Việc này không có trong bộ hôm nay. Mở /quests để xem lại nhé.');
  if (assignment.completed_at) return reply('Bạn làm xong việc này rồi. Xem tiến độ bằng /quests nha.');
  const q = dailyQuestion(kind,day);
  if (index === undefined) {
    const buttons = q.options.map((option,n) =>
      button([i.customId, q.index, n].join(':'),option));
    return reply('**' + q.text + '**\n' + (kind==='choice'
      ? 'Chọn một phương án bạn thích. Wủy chỉ ghi nhận bạn đã tham gia.'
      : 'Chọn một đáp án nhé. Chưa đúng thì thử lại được.'),
      [new ActionRowBuilder().addComponents(buttons)]);
  }
  if (index !== String(q.index) || !q.options.some((_,n) => String(n) === selected)) {
    return reply('Câu hỏi đã thay đổi. Mở lại /quests nha.');
  }
  if (kind==='quiz' && Number(selected)!==q.correct) {
    return reply('Chưa đúng rồi. Thử chọn đáp án khác ở câu hỏi phía trên nhé. Tiến độ vẫn giữ nguyên.');
  }
  if (!store.completeQuest(guild,user,day,kind,at)) return reply('Chưa ghi thêm lượt. Mở /quests để kiểm tra nhé.');
  const done = rows.filter(q => q.completed_at).length + 1;
  const text = kind==='quiz' ? '**Đúng rồi!** ' + q.explanation : '**Đã ghi nhận lượt chọn của bạn!**';
  const progress = done===3 ? '🎉 **3/3** · Xong cả ba việc rồi, Wủy Con ơi!' : '**' + done + '/3** · Bấm **Xem tiến độ mới** trên bảng hoặc mở /quests.';
  // Queue completion exactly like Voice and Reaction, even if the private reply fails.
  const delivery = notify?.(user,kind,day);
  await Promise.all([delivery, reply(text + '\n\n' + progress)]);
}
