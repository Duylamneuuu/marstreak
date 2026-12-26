import { handleQuestion, isQuestion } from './questions.js';
import { streakReply } from './streak.js';
import { MessageFlags } from 'discord.js';
import { makeCheckInReply } from './checkin-reply.js';
import { makeQuestBoard, makeQuestHelp, questHelpId, questRefreshId, swapPrefix } from './quest-reply.js';

function displayDay(day) {
  return day.split('-').reverse().join('/');
}

export function createDailyInteractionHandler({
  config, store, pool, voice, isOnline, commandMention, readSourceBots, readReactionTarget, canReply, notify,
}) {
  return async interaction => {
    if (interaction.guildId !== config.guildId) return;
    if (config.questions && isQuestion(interaction)) {
      return handleQuestion(interaction, {config, store, isOnline, notify});
    }
    const contextFor = at => interaction.inCachedGuild() ? {
      channels: interaction.guild.channels.cache, emojis: interaction.guild.emojis?.cache, member: interaction.member,
      botMember: interaction.guild.members.me, at,
    } : undefined;
    if (interaction.isButton() && interaction.customId === questHelpId) {
      const quests = isOnline() ? store.getQuests(config.guildId, interaction.user.id, store.currentDay()) : null;
      return await interaction.reply({
        ...makeQuestHelp({ quests, pool, context: contextFor(new Date()), checkInCommand: commandMention('checkin'), questsCommand: commandMention('quests'), resetTime: config.resetTime }),
        flags: MessageFlags.Ephemeral,
      });
    }
    const refresh = interaction.isButton() && interaction.customId === questRefreshId;
    const command = interaction.isChatInputCommand() && interaction.commandName;
    if (command === 'streak' || (interaction.isButton() && interaction.customId === 'dc1:streak')) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const status = store.getStreak(config.guildId, interaction.user.id);
      const reply = await streakReply(status, config.resetTime);
      try {
        return await interaction.editReply(reply);
      } catch (error) {
        if (!reply.files || ![50013, 40005].includes(error.code)) throw error;
        return await interaction.editReply({ content: reply.content });
      }
    }
    const swap = interaction.isStringSelectMenu?.() && interaction.customId.startsWith(swapPrefix);
    if (!swap && !refresh && command !== 'checkin' && command !== 'quests') return;

    const accepted = isOnline();
    const acknowledgement = interaction.deferReply({ flags: MessageFlags.Ephemeral });
    async function deliver(send, payload) {
      try {
        return await send(payload);
      } catch (error) {
        if (!payload.files || ![50013, 40005].includes(error.code)) throw error;
        const { files, embeds, ...rest } = payload;
        const textOnly = embeds.map(embed => {
          const { image, thumbnail, ...text } = embed.toJSON();
          return text;
        });
        return send({ ...rest, embeds: textOnly });
      }
    }
    const reconnect = 'Wủy đang kết nối lại. Bạn thử sau một chút nha.';

    const at = new Date(interaction.createdTimestamp);
    const { guildId } = config;
    const userId = interaction.user.id;
    const day = store.currentDay(at);
    let checkIn;
    const saved = () => 'Đã ghi điểm danh ngày **' + displayDay(day) + '**.';
    const resetReply = () => (checkIn ? saved() + ' Chuỗi **' + checkIn.streak + ' ngày**. ' : '')
      + 'Đã sang ngày mới. Dùng ' + commandMention('checkin') + ' để nhận nhiệm vụ hôm nay.';

    try {
      // Persist Discord's receipt date independently of quest availability and API latency.
      try {
        if (accepted && command === 'checkin') checkIn = store.recordCheckIn(guildId, userId, at);
      } finally {
        await acknowledgement;
      }
      if (!accepted) return await interaction.editReply(reconnect);
      if (day !== store.currentDay()) return await interaction.editReply(resetReply());
      const context = contextFor(at);
      const current = store.getQuests(guildId, userId, day);
      if (swap && (!context || interaction.customId !== swapPrefix + day || !current.length || store.exchanged(guildId,userId,day))) {
        return await interaction.editReply('Bảng này đã cũ hoặc bạn đã đổi hôm nay. Mở /quests để xem lại nha.');
      }
      const needsTargets = context && !current.length && (checkIn || store.hasCheckIn(guildId, userId, day));
      if ((needsTargets || swap) && isOnline()) {
        const room = context.channels.get(config.reactionTarget?.channelId);
        [context.sourceBots, context.reactionMessage, context.canReply] = await Promise.all([
          readSourceBots(interaction.guild), readReactionTarget?.(room),
          canReply?.(context.channels.get(config.chatId), userId),
        ]);
        context.botMember = interaction.guild.members.me;
      }
      if (day !== store.currentDay()) return await interaction.editReply(resetReply());
      if (!isOnline()) return await interaction.editReply(checkIn ? saved() + ' ' + reconnect : reconnect);

      // Flush pre-assignment Voice time and use the grant time as the event-credit boundary.
      voice.checkpoint(userId, Date.now());
      const grantTime = new Date();
      if (store.currentDay(grantTime) !== day) return await interaction.editReply(resetReply());
      if (context) context.at = grantTime;
      let notice;
      if (swap) {
        const kind = interaction.values[0];
        const changed = store.exchange(guildId, userId, day, kind, rows => pool.replacement(context, rows, kind, store.history(guildId,userId,day)));
        notice = changed ? 'Đã đổi **' + pool.name(kind) + '**. Việc mới ở cuối bảng.'
          : 'Chưa đổi được. Việc đã xong, lượt đổi đã dùng hoặc chưa có việc phù hợp để thay.';
      }
      const eligible = needsTargets ? (pool.choices?.(context, store.history(guildId,userId,day)) ?? pool.eligibleKinds(context)) : [];
      const quests = store.questsAfterCheckIn(guildId, userId, grantTime, eligible, () => new Date());
      if (day !== store.currentDay()) return await interaction.editReply(resetReply());
      const board = await makeQuestBoard(quests, {
        day, owner: config.questions ? userId : undefined,
        notice, swapDay: pool.replacement && !store.exchanged(guildId,userId,day) ? day : undefined,
        pool, context, voiceSeconds: config.voiceSeconds, resetTime: config.resetTime,
        checkInCommand: commandMention('checkin'),
      });
      if (day !== store.currentDay()) return await interaction.editReply(resetReply());
      if (!checkIn) return await deliver(p => interaction.editReply(p), board);
      await deliver(p => interaction.editReply(p), makeCheckInReply({ ...checkIn, quests }));
      return await deliver(p => interaction.followUp(p), day === store.currentDay()
        ? { ...board, flags: MessageFlags.Ephemeral }
        : { content: resetReply(), flags: MessageFlags.Ephemeral });
    } catch (error) {
      const retry = day !== store.currentDay() ? resetReply()
        : checkIn ? saved() + ' Dùng ' + commandMention('quests') + ' để mở nhiệm vụ nha.'
        : 'Wủy chưa hiện được kết quả. Bạn thử lại ' + commandMention(command || 'quests') + ' sau một chút nha.';
      await interaction.editReply({ content: retry });
      throw error;
    }
  };
}
