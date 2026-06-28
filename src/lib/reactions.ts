import type { ReactionType } from "@prisma/client";

// The fixed set of reactions available on posts and comments.
export const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: "LIKE", emoji: "👍", label: "Like" },
  { type: "LOVE", emoji: "❤️", label: "Love" },
  { type: "CELEBRATE", emoji: "🎉", label: "Celebrate" },
  { type: "WOW", emoji: "😮", label: "Wow" },
  { type: "SAD", emoji: "😢", label: "Sad" },
];

export const REACTION_TYPES: ReactionType[] = REACTIONS.map((r) => r.type);

export type ReactionSummary = {
  counts: Partial<Record<ReactionType, number>>;
  total: number;
  userReaction: ReactionType | null;
};

// Aggregate raw reaction rows into per-type counts, plus the current user's pick.
export function summarizeReactions(
  reactions: { type: ReactionType; userId: string }[],
  currentUserId: string | null
): ReactionSummary {
  const counts: Partial<Record<ReactionType, number>> = {};
  let userReaction: ReactionType | null = null;

  for (const r of reactions) {
    counts[r.type] = (counts[r.type] ?? 0) + 1;
    if (currentUserId && r.userId === currentUserId) userReaction = r.type;
  }

  return { counts, total: reactions.length, userReaction };
}
