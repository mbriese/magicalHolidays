import { NextRequest, NextResponse } from "next/server";
import type { ReactionType } from "@prisma/client";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { REACTION_TYPES, summarizeReactions } from "@/lib/reactions";

export const dynamic = "force-dynamic";

// POST /api/reactions  { type, postId? , commentId? }
// Toggles the current user's reaction on a post OR a comment:
//  - no existing reaction -> create
//  - same type -> remove (toggle off)
//  - different type -> switch
// Returns the updated reaction summary for that target.
export async function POST(request: NextRequest) {
  const currentUser = await getAuthUser();
  if (!currentUser) {
    return NextResponse.json({ error: "You must be signed in to react." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const type = body.type as ReactionType;
    const postId: string | undefined = body.postId || undefined;
    const commentId: string | undefined = body.commentId || undefined;

    if (!REACTION_TYPES.includes(type)) {
      return NextResponse.json({ error: "Invalid reaction type." }, { status: 400 });
    }
    if ((!postId && !commentId) || (postId && commentId)) {
      return NextResponse.json(
        { error: "Provide exactly one of postId or commentId." },
        { status: 400 }
      );
    }

    const userId = currentUser.id;

    if (postId) {
      const existing = await prisma.reaction.findUnique({
        where: { userId_postId: { userId, postId } },
      });
      if (!existing) {
        await prisma.reaction.create({ data: { type, userId, postId } });
      } else if (existing.type === type) {
        await prisma.reaction.delete({ where: { id: existing.id } });
      } else {
        await prisma.reaction.update({ where: { id: existing.id }, data: { type } });
      }

      const reactions = await prisma.reaction.findMany({
        where: { postId },
        select: { type: true, userId: true },
      });
      return NextResponse.json(summarizeReactions(reactions, userId));
    }

    // commentId branch
    const existing = await prisma.reaction.findUnique({
      where: { userId_commentId: { userId, commentId: commentId! } },
    });
    if (!existing) {
      await prisma.reaction.create({ data: { type, userId, commentId } });
    } else if (existing.type === type) {
      await prisma.reaction.delete({ where: { id: existing.id } });
    } else {
      await prisma.reaction.update({ where: { id: existing.id }, data: { type } });
    }

    const reactions = await prisma.reaction.findMany({
      where: { commentId },
      select: { type: true, userId: true },
    });
    return NextResponse.json(summarizeReactions(reactions, userId));
  } catch (error) {
    console.error("Error saving reaction:", error);
    return NextResponse.json({ error: "Failed to save reaction" }, { status: 500 });
  }
}
