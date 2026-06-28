import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { BlogPostForm } from "../../BlogPostForm";
import type { BlogCategory } from "@/types";

export const dynamic = "force-dynamic";

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });

  if (!post) {
    notFound();
  }

  return (
    <BlogPostForm
      mode="edit"
      initial={{
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt ?? "",
        content: post.content,
        category: post.category as BlogCategory,
        isPublished: post.isPublished,
      }}
    />
  );
}
