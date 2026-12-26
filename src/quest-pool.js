import { sampleGroups } from './weighted-groups.js';
import { randomInt } from 'node:crypto';


const easy = new Set(['wheat-tarot','wheat-coinflip','dyno-roll','zodiac-coinflip']);
function family(kind, external) {
  if (external(kind)) return 'commands';
  if (['chat','reply'].includes(kind)) return 'chat';
  if (['reaction','forum'].includes(kind)) return 'reaction';
  return kind;
}

function choose(options, history) {
  if (history.beginner && options.includes('chat') && !history.yesterday?.includes('chat')) return 'chat';
  const fresh = options.filter(k => !history.yesterday?.includes(k));
  if (fresh.length) options = fresh;
  const simple = options.filter(k => easy.has(k));
  if (simple.length && (history.beginner || randomInt(4) !== 0)) options = simple;
  return options[randomInt(options.length)];
}

export function groupChoices(kinds, external, history = {}) {
  const groups = Map.groupBy(new Set(kinds), kind => family(kind, external));
  if (groups.has('choice') || groups.has('quiz')) {
    return sampleGroups(groups, history.beginner).map(k => choose(groups.get(k), history));
  }
  const choices = [...groups.values()].map(options => choose(options, history));
  // When there are alternatives, rest Voice more often after a Voice day.
  if (choices.length > dailyQuestCount && choices.includes('voice')) {
    const rested = history.yesterday?.includes('voice');
    const other = choices.find(k => external(k));
    if (history.beginner && other) {
      // Keep chat and emoji in the starter set. Avoid consecutive Voice days.
      choices.splice(choices.indexOf(rested || randomInt(3) !== 0 ? 'voice' : other), 1);
    } else if (randomInt(4) < (rested ? 3 : 1)) {
      choices.splice(choices.indexOf('voice'), 1);
    }
  }
  return choices;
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

  const external = kind => quests.get(kind)?.sourceBotId;
  const legacy = enabled.every(external);
  const trial = enabled.includes('choice') || enabled.includes('quiz');
  const group = kind => legacy ? kind : family(kind, external);
  return {
    validateGroups() {
      if (trial && new Set(enabled.filter(k => !external(k)).map(group)).size < dailyQuestCount) {
        throw new Error('Thử câu hỏi cần ba nhóm không phụ thuộc lệnh ngoài trong ba ngày đầu.');
      }
      if (new Set(enabled.map(group)).size < dailyQuestCount) {
        throw new Error('LAB_QUEST_POOL cần 3 nhóm khác nhau. Chat và Reply cùng nhóm. Các lệnh ngoài cùng nhóm.');
      }
    },
    replacement(context, current, remove, history = {}) {
      const retained = new Set(current.filter(q => q.kind !== remove).map(q => group(q.kind)));
      let options = this.eligibleKinds(context).filter(k => k !== remove && !retained.has(group(k)));
      if (history.beginner && trial) {
        options = options.filter(k => !external(k));
      }
      if (remove === 'chat' && options.includes('reply')) return 'reply';
      if (remove === 'reply' && options.includes('chat')) return 'chat';
      const different = options.filter(k => group(k) !== group(remove));
      const candidates = groupChoices(different.length ? different : options, external, { beginner: true });
      return candidates.length ? candidates[randomInt(candidates.length)] : null;
    },
    choices(context, history) {
      // Old bot-only demos have no native activities. Keep their explicit legacy pool usable.
      if (legacy) return this.eligibleKinds(context);
      let kinds = this.eligibleKinds(context);
      if (history?.beginner && trial) {
        kinds = kinds.filter(k => !external(k));
      }
      return groupChoices(kinds, external, history);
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
