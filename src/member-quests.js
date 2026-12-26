import { ChannelType, PermissionFlagsBits as P, MessageType } from 'discord.js';
import { questNames } from './quest-names.js';

export function memberQuests({guildId, chatId, forumId}) {
  const visible = (room, ctx, permission) => Boolean(room && ctx.botMember && ctx.member
    && room.permissionsFor(ctx.botMember)?.has([P.ViewChannel, P.ReadMessageHistory])
    && room.permissionsFor(ctx.member)?.has([P.ViewChannel, P.ReadMessageHistory, permission]));
  const chat = ctx => chatId && ctx.channels.get(chatId);
  const canChat = ctx => chat(ctx)?.type === ChannelType.GuildText && visible(chat(ctx), ctx, P.SendMessages);
  function proof(message, reply) {
    if (!chatId || message.guildId !== guildId || message.channelId !== chatId ||
        !message.author?.id || message.author.bot || message.webhookId || message.system ||
        !Number.isFinite(message.createdTimestamp)) return null;
    if (reply) {
      if (message.type !== MessageType.Reply || !message.reference?.messageId ||
          message.reference.channelId !== chatId || !message.target?.id ||
          message.target.id === message.author.id || message.target.bot) return null;
    } else if (![MessageType.Default, MessageType.Reply].includes(message.type)) return null;
    const at = new Date(message.createdTimestamp);
    return {userId:message.author.id, at, startedAt:at};
  }
  return [
    { kind:'chat', eligible:canChat, verify:m=>proof(m,false),
      instruction:()=> 'Mở <#'+chatId+'>, chạm ô nhắn tin bên dưới và gửi một lời chào hoặc góp chuyện cùng mọi người.' },
    { kind:'reply', eligible:ctx=>canChat(ctx) && ctx.canReply === true, verify:m=>proof(m,true),
      instruction:()=> 'Mở <#'+chatId+'>. Nhấn giữ tin của một bạn khác (máy tính: nhấp chuột phải), chọn **Trả lời / Reply**, viết câu trả lời và gửi. Chọn tin của người thật nhé.' },
    { kind:'forum', eligible:ctx=>Boolean(forumId && ctx.channels.get(forumId)?.type===ChannelType.GuildForum &&
        [...ctx.channels.values()].some(t=>t.type===ChannelType.PublicThread && t.parentId===forumId &&
          !t.archived && !t.locked && visible(t,ctx,P.AddReactions))),
      instruction:()=> 'Mở <#'+forumId+'>, chọn một bài đang mở. Nhấn giữ tin đầu bài (máy tính: di chuột lên tin), chọn mặt cười rồi thêm một emoji mới.',
      verify:({packet,room},at)=>{
        const d=packet.d, u=d?.member?.user;
        if (!forumId || packet.t!=='MESSAGE_REACTION_ADD' || d?.guild_id!==guildId ||
            !u?.id || u.id!==d.user_id || u.bot ||
            room?.type!==ChannelType.PublicThread || room.parentId!==forumId || room.archived || room.locked ||
            room.id!==d.channel_id || d.message_id!==room.id) return null;
        return {userId:u.id,at};
      } },
  ].map(q=>({...q,name:questNames[q.kind].name}));
}
