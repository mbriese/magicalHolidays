import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getDisplayName } from "@/lib/displayName";

export const dynamic = "force-dynamic";

// GET /api/blog/[slug] - Public single published post by slug
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const post = await prisma.blogPost.findFirst({
      where: { slug, isPublished: true },
      include: {
        author: {
          select: {
            name: true,
            firstName: true,
            lastName: true,
            title: true,
            preferredName: true,
            displayPreference: true,
          },
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const { author, ...rest } = post;
    return NextResponse.json({
      ...rest,
      authorName: author ? getDisplayName(author) : null,
    });
  } catch (error) {
    console.error("Error fetching blog post:", error);
    return NextResponse.json(
      { error: "Failed to fetch blog post" },
      { status: 500 }
    );
  }
}
