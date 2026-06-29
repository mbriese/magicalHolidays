import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminUser } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { cleanProfanity, cleanMaybe } from "@/lib/profanity";

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = ["PARK_UPDATE", "HOLIDAY_EVENT", "GENERAL", "TIP"];

// GET /api/admin/blog - All posts (incl. drafts) for the admin dashboard
export async function GET() {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const posts = await prisma.blogPost.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        isPublished: true,
        publishedAt: true,
        updatedAt: true,
        createdAt: true,
      },
    });
    return NextResponse.json(posts);
  } catch (error) {
    console.error("Error fetching admin blog posts:", error);
    return NextResponse.json({ error: "Failed to fetch posts" }, { status: 500 });
  }
}

// POST /api/admin/blog - Create a new post
export async function POST(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { title, content, excerpt, category, isPublished } = body;
    const slugInput = body.slug;

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and content are required" },
        { status: 400 }
      );
    }

    const category_ = category || "GENERAL";
    if (!VALID_CATEGORIES.includes(category_)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    const slug = slugify(slugInput || title);

    const existing = await prisma.blogPost.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: `A post with the slug "${slug}" already exists. Choose a different title or slug.` },
        { status: 409 }
      );
    }

    const published = Boolean(isPublished);

    const post = await prisma.blogPost.create({
      data: {
        title: cleanProfanity(title),
        slug,
        excerpt: cleanMaybe(excerpt || null),
        content: cleanProfanity(content),
        category: category_,
        isPublished: published,
        publishedAt: published ? new Date() : null,
        authorId: admin.id,
      },
    });

    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    console.error("Error creating blog post:", error);
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}
