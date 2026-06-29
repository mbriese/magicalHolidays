import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { commentAuthorSelect, mapComment } from "@/lib/comments";
import { summarizeReactions } from "@/lib/reactions";
import { cleanProfanity } from "@/lib/profanity";

export const dynamic = "force-dynamic";

const MAX_COMMENT_LENGTH = 2000;

// GET /api/blog/[slug]/comments
// Returns the post's reaction summary and its comment thread.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const post = await prisma.blogPost.findFirst({
      where: { slug, isPublished: true },
      select: {
        id: true,
        reactions: { select: { type: true, userId: true } },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const currentUser = await getAuthUser();
    const currentUserId = currentUser?.id ?? null;
    const isAdmin = currentUser?.role === "ADMIN";

    const comments = await prisma.comment.findMany({
      where: { postId: post.id, parentId: null },
      orderBy: { createdAt: "asc" },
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

    return NextResponse.json({
      postId: post.id,
      postReactions: summarizeReactions(post.reactions, currentUserId),
      comments: comments.map((c) => mapComment(c, currentUserId, isAdmin)),
      currentUserId,
    });
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 });
  }
}

// POST /api/blog/[slug]/comments  { content, parentId? }
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const currentUser = await getAuthUser();
  if (!currentUser) {
    return NextResponse.json({ error: "You must be signed in to comment." }, { status: 401 });
  }

  try {
    const { slug } = await params;
    const body = await request.json();
    const content = (body.content ?? "").trim();
    const parentId: string | undefined = body.parentId || undefined;

    if (!content) {
      return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
    }
    if (content.length > MAX_COMMENT_LENGTH) {
      return NextResponse.json(
        { error: `Comment is too long (max ${MAX_COMMENT_LENGTH} characters).` },
        { status: 400 }
      );
    }

    const post = await prisma.blogPost.findFirst({
      where: { slug, isPublished: true },
      select: { id: true },
    });
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Enforce one-level threading: a reply always attaches to a top-level comment.
    let resolvedParentId: string | null = null;
    if (parentId) {
      const parent = await prisma.comment.findUnique({
        where: { id: parentId },
        select: { id: true, postId: true, parentId: true },
      });
      if (!parent || parent.postId !== post.id) {
        return NextResponse.json({ error: "Parent comment not found." }, { status: 400 });
      }
      resolvedParentId = parent.parentId ?? parent.id;
    }

    const created = await prisma.comment.create({
      data: {
        content: cleanProfanity(content),
        postId: post.id,
        authorId: currentUser.id,
        parentId: resolvedParentId,
      },
      include: {
        author: { select: commentAuthorSelect },
        reactions: { select: { type: true, userId: true } },
      },
    });

    return NextResponse.json(mapComment(created, currentUser.id, currentUser.role === "ADMIN"), {
      status: 201,
    });
  } catch (error) {
    console.error("Error creating comment:", error);
    return NextResponse.json({ error: "Failed to create comment" }, { status: 500 });
  }
}
