import { ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { questionRow } from './questions.js';
import { dailyQuestCount } from './quest-pool.js';
import { questVisual } from './quest-visual.js';

export const questRefreshId = 'dc1:refresh-quests';
export const questHelpId = 'dc1:quest-help';

function questActions({ includeHelp = true } = {}) {
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder()
    .setCustomId(questRefreshId)
    .setStyle(ButtonStyle.Secondary)
    .setLabel('Xem tiến độ mới'));
  if (includeHelp) row.addComponents(new ButtonBuilder()
    .setCustomId(questHelpId)
    .setStyle(ButtonStyle.Secondary)
    .setLabel('Cách làm nhiệm vụ'));
  if (includeHelp) row.addComponents(new ButtonBuilder()
    .setCustomId('dc1:streak').setStyle(ButtonStyle.Secondary).setLabel('🔥 Xem chuỗi'));
  return [row];
}

export const swapPrefix = 'dc1:swap:';

export function makeQuestHelp({ checkInCommand, questsCommand, resetTime, quests, pool, context }) {
  const lines = quests?.length ? quests.map(q =>
    (q.completed_at ? '✅ ' : '• ') + '**' + pool.name(q.kind) + '**' +
      (q.completed_at ? ' · Xong' : '\n' + pool.instruction(q, context)))
    : ['Gõ ' + checkInCommand + ' để điểm danh. Nếu đã điểm danh, mở ' + questsCommand + ' để xem bảng hôm nay.'];
  if (quests?.some(q => !q.completed_at && q.kind.includes('-'))) {
    lines.push('Trong ô chat, gõ dấu / rồi nhập tên lệnh. Chọn dòng có đúng tên bot, điền các ô bắt buộc và bấm gửi. Phản hồi chỉ bạn thấy sẽ không được tính.');
  }
  lines.push('Bấm **Xem tiến độ mới** sau khi làm. Điểm danh là đủ giữ chuỗi, kể cả khi chưa xong cả ba việc. Ngày mới bắt đầu lúc ' + resetTime + ' (giờ Việt Nam).');
  return {
    embeds: [new EmbedBuilder().setColor(0xe85e3c).setTitle('Cách làm hôm nay').setDescription(lines.join('\n\n'))],
    components: questActions({ includeHelp: false }),
  };
}

const progressCopy = [
  'Chọn việc nào làm trước cũng được. Làm xong, Wủy tự đánh dấu nha.',
  'Xong một việc rồi nè. Còn hai việc nữa.',
  'Còn một việc nữa thôi, Wủy Con ơi!',
  'Xong cả ba việc rồi! Mai ghé Ổ Wủy tiếp nha ✨',
];

export async function makeQuestBoard(quests, { pool, context, voiceSeconds, resetTime, checkInCommand, swapDay, notice, day, owner }) {
  if (!quests?.length) {
    return {
      content: Array.isArray(quests) ? 'Đã điểm danh. Wủy đang chờ đủ ba việc bạn có thể làm. Bạn mở lại `/quests` sau nha.' : 'Wủy Con chưa điểm danh hôm nay. Dùng ' + checkInCommand + ' để giữ chuỗi và nhận ba nhiệm vụ nha.',
      embeds: [],
      components: [],
    };
  }

  const done = quests.filter(quest => quest.completed_at).length;
  const lines = quests.map((quest, index) => {
    const heading = (quest.completed_at ? '✅ ' : '⬜ ') + '**' + (index + 1) + '. ' + pool.name(quest.kind) + '**';
    return quest.completed_at ? heading : heading + '\n' + pool.instruction(quest, context);
  });
  const content = [
    '**Nhiệm vụ hôm nay · ' + done + '/' + dailyQuestCount + '**',
    '',
    lines.join('\n\n'),
    '',
    ...(notice ? [notice] : []),
    progressCopy[done],
    ...(done < dailyQuestCount ? ['Bấm **Xem tiến độ mới** để cập nhật bảng nha.'] : []),
    'Làm mới lúc **' + resetTime + '** (giờ Việt Nam).',
  ].join('\n');

  const components = questActions();
  const questions = questionRow(quests,day,owner);
  if (questions) components.unshift(questions);
  if (swapDay && done < dailyQuestCount) {
    components.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
      .setCustomId(swapPrefix + swapDay)
      .setPlaceholder('Đổi ngay 1 việc · 1 lần/ngày')
      .addOptions(quests.filter(q => !q.completed_at).map(q => ({
        label: pool.name(q.kind), value: q.kind,
        description: q.kind === 'voice' ? 'Đổi sẽ bỏ thời gian Voice đã tích lũy cho việc này.' : 'Giữ nguyên hai việc còn lại.',
      })))));
  }
  return {
    ...await questVisual(content, quests, voiceSeconds),
    components,
  };
}

export async function makeQuestUpdate(quests, kind, { pool, voiceSeconds }) {
  const done = quests.filter(quest => quest.completed_at).length;
  const heading = done === dailyQuestCount
    ? '🎉 Xong cả ba việc rồi, Wủy Con ơi!'
    : '✅ Đã tính **' + pool.name(kind) + '** nha.';
  const content = heading + '\n**' + done + '/' + dailyQuestCount
    + '** hôm nay. Xem lại bằng `/quests` trong server.';
  return questVisual(content, quests, voiceSeconds, { compact: true, completedKind: kind });
}
