import { randomInt } from 'node:crypto';

// Pick at most one option per activity before SQLite draws three groups.
export function groupChoices(kinds, external) {
  const groups = new Map();
  for (const kind of new Set(kinds)) {
    const key = external(kind) ? 'commands' : ['chat','reply'].includes(kind) ? 'chat'
      : ['reaction','forum'].includes(kind) ? 'reaction' : kind;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(kind);
  }
  return [...groups].map(([key, options]) => {
    if (key === 'commands') {
      const simple = options.filter(k => ['wheat-tarot','wheat-coinflip','dyno-roll','zodiac-coinflip'].includes(k));
      if (simple.length && randomInt(4) !== 0) options = simple;
    }
    return options[randomInt(options.length)];
  });
}

export const dailyQuestCount = 3;
export const defaultQuestKinds = ['voice', 'reaction', 'community'];

export function enabledQuestKinds(configuredKinds, defaults = defaultQuestKinds) {
  return configuredKinds === undefined ? defaults : configuredKinds.split(',').map(kind => kind.trim());
}

export function createQuestPool(definitions, configuredKinds) {
  const quests = new Map(definitions.map(quest => [quest.kind, quest]));
  if (quests.size !== definitions.length) throw new Error('Quest kind phải duy nhất.');

  const enabled = enabledQuestKinds(configuredKinds, definitions.filter(quest => quest.defaultEnabled).map(quest => quest.kind));
  if (new Set(enabled).size !== enabled.length || enabled.some(kind => !quests.has(kind))) {
    throw new Error('LAB_QUEST_POOL chứa quest chưa đăng ký hoặc trùng nhau.');
  }
  if (enabled.length < dailyQuestCount) throw new Error('LAB_QUEST_POOL cần ít nhất 3 quest.');

  return {
    choices(context) {
      // Old bot-only demos have no native activities. Keep their explicit legacy pool usable.
      if (enabled.every(kind => quests.get(kind).sourceBotId)) return this.eligibleKinds(context);
      return groupChoices(this.eligibleKinds(context), kind => quests.get(kind).sourceBotId);
    },
    eligibleKinds(context) {
      return enabled.filter(kind => quests.get(kind).eligible(context));
    },
    name(kind) {
      return quests.get(kind)?.name ?? kind;
    },
    instruction(assignment, context) {
      return quests.get(assignment.kind)?.instruction(assignment, context) ?? 'Nhiệm vụ này đang tạm đóng.';
    },
    completeFromEvent(store, guildId, kind, event, observedAt = new Date(), disconnectedAt) {
      // Keep accepting verified completions for today's assignments when a kind
      // has been removed from the pool for new assignments.
      const proof = quests.get(kind)?.verify?.(event, observedAt);
      if (!proof) return null;
      const day = store.currentDay(proof.at);
      if (day !== store.currentDay(observedAt)) return null;
      // Untimestamped replayed events are only credible for assignments
      // that existed before the outage, within the same reset day.
      const startedAt = proof.startedAt ?? disconnectedAt ?? proof.at;
      return store.completeQuest(guildId, proof.userId, day, kind, proof.at, startedAt)
        ? { userId: proof.userId, day } : null;
    },
  };
}
