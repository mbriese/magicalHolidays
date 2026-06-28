import type { ReactionType } from "@prisma/client";
import { getDisplayName, type UserForDisplay } from "./displayName";
import { summarizeReactions, type ReactionSummary } from "./reactions";

// Author fields needed to render a display name. Reused across comment queries.
export const commentAuthorSelect = {
  name: true,
  firstName: true,
  lastName: true,
  title: true,
  preferredName: true,
  displayPreference: true,
} as const;

export type CommentDTO = {
  id: string;
  content: string;
  edited: boolean;
  createdAt: string;
  authorId: string;
  authorName: string;
  parentId: string | null;
  canModify: boolean;
  reactions: ReactionSummary;
  replies: CommentDTO[];
};

type DbComment = {
  id: string;
  content: string;
  edited: boolean;
  createdAt: Date;
  authorId: string;
  parentId: string | null;
  author: UserForDisplay;
  reactions: { type: ReactionType; userId: string }[];
  replies?: DbComment[];
};

export function mapComment(
  c: DbComment,
  currentUserId: string | null,
  isAdmin: boolean
): CommentDTO {
  return {
    id: c.id,
    content: c.content,
    edited: c.edited,
    createdAt: c.createdAt.toISOString(),
    authorId: c.authorId,
    authorName: getDisplayName(c.author),
    parentId: c.parentId,
    canModify: !!currentUserId && (c.authorId === currentUserId || isAdmin),
    reactions: summarizeReactions(c.reactions, currentUserId),
    replies: (c.replies ?? []).map((r) => mapComment(r, currentUserId, isAdmin)),
  };
}
