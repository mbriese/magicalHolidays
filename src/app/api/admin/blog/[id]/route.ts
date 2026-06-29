import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminUser } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { cleanProfanity, cleanMaybe } from "@/lib/profanity";

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = ["PARK_UPDATE", "HOLIDAY_EVENT", "GENERAL", "TIP"];

// GET /api/admin/blog/[id] - Fetch a single post (incl. drafts) for editing
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  return NextResponse.json(post);
}

// PATCH /api/admin/blog/[id] - Update a post
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.blogPost.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const body = await request.json();
    const { title, content, excerpt, category, isPublished } = body;

    if (category && !VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    // Resolve slug if title or slug changed; guard uniqueness against other posts.
    let slug = existing.slug;
    if (body.slug || title) {
      const candidate = slugify(body.slug || title);
      if (candidate !== existing.slug) {
        const clash = await prisma.blogPost.findUnique({ where: { slug: candidate } });
        if (clash && clash.id !== id) {
          return NextResponse.json(
            { error: `A post with the slug "${candidate}" already exists.` },
            { status: 409 }
          );
        }
        slug = candidate;
      }
    }

    // Manage publishedAt as the post transitions in/out of published state.
    const willPublish =
      typeof isPublished === "boolean" ? isPublished : existing.isPublished;
    let publishedAt = existing.publishedAt;
    if (willPublish && !existing.publishedAt) {
      publishedAt = new Date();
    } else if (!willPublish) {
      publishedAt = null;
    }

    const post = await prisma.blogPost.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title: cleanProfanity(title) } : {}),
        ...(content !== undefined ? { content: cleanProfanity(content) } : {}),
        ...(excerpt !== undefined ? { excerpt: cleanMaybe(excerpt || null) } : {}),
        ...(category !== undefined ? { category } : {}),
        slug,
        isPublished: willPublish,
        publishedAt,
      },
    });

    return NextResponse.json(post);
  } catch (error) {
    console.error("Error updating blog post:", error);
    return NextResponse.json({ error: "Failed to update post" }, { status: 500 });
  }
}

// DELETE /api/admin/blog/[id] - Delete a post
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    await prisma.blogPost.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting blog post:", error);
    return NextResponse.json({ error: "Failed to delete post" }, { status: 500 });
  }
}
