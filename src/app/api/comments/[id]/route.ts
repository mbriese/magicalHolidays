import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { commentAuthorSelect, mapComment } from "@/lib/comments";
import { cleanProfanity } from "@/lib/profanity";

export const dynamic = "force-dynamic";

const MAX_COMMENT_LENGTH = 2000;

// PATCH /api/comments/[id]  { content }  — author only
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = await getAuthUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }
    if (existing.authorId !== currentUser.id) {
      return NextResponse.json({ error: "You can only edit your own comments." }, { status: 403 });
    }

    const body = await request.json();
    const content = (body.content ?? "").trim();
    if (!content) {
      return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
    }
    if (content.length > MAX_COMMENT_LENGTH) {
      return NextResponse.json(
        { error: `Comment is too long (max ${MAX_COMMENT_LENGTH} characters).` },
        { status: 400 }
      );
    }

    const updated = await prisma.comment.update({
      where: { id },
      data: { content: cleanProfanity(content), edited: true },
      include: {
        author: { select: commentAuthorSelect },
        reactions: { select: { type: true, userId: true } },
        replies: {
          orderBy: { createdAt: "asc" },
          include: {
            author: { select: commentAuthorSelect },
            reactions: { select: { type: true, userId: true } },
          },
        },
      },
    });

    return NextResponse.json(mapComment(updated, currentUser.id, currentUser.role === "ADMIN"));
  } catch (error) {
    console.error("Error updating comment:", error);
    return NextResponse.json({ error: "Failed to update comment" }, { status: 500 });
  }
}

// DELETE /api/comments/[id]  — author or admin
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = await getAuthUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    const isAdmin = currentUser.role === "ADMIN";
    if (existing.authorId !== currentUser.id && !isAdmin) {
      return NextResponse.json({ error: "Not allowed to delete this comment." }, { status: 403 });
    }

    // Cascade removes any replies and reactions tied to this comment.
    await prisma.comment.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return NextResponse.json({ error: "Failed to delete comment" }, { status: 500 });
  }
}
