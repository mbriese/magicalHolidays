import Link from "next/link";
import prisma from "@/lib/prisma";
import { blogCategoryLabels, type BlogCategory } from "@/types";
import { DeletePostButton } from "./DeletePostButton";

export const dynamic = "force-dynamic";

function formatDate(date: Date | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function AdminBlogPage() {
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
    },
  });

  return (
    <div className="animate-fade-in">
      <div className="bg-linear-to-r from-[#1F2A44] to-midnight-600 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl font-bold text-white mb-2">
              Blog Admin ✍️
            </h1>
            <p className="text-[#E5E5E5]">Create and manage News &amp; Updates posts.</p>
          </div>
          <Link href="/admin/blog/new" className="btn-magical whitespace-nowrap">
            + New Post
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {posts.length === 0 ? (
          <div className="text-center py-20">
            <span className="text-6xl mb-6 block">📝</span>
            <h2 className="font-serif text-2xl font-bold text-[#1F2A44] dark:text-white mb-3">
              No posts yet
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Write your first News &amp; Updates post.
            </p>
            <Link href="/admin/blog/new" className="btn-magical">
              + New Post
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E5E5E5] dark:border-slate-700">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF4EF] dark:bg-slate-800 text-left">
                <tr>
                  <th className="px-4 py-3 font-semibold text-[#1F2A44] dark:text-white">Title</th>
                  <th className="px-4 py-3 font-semibold text-[#1F2A44] dark:text-white">Category</th>
                  <th className="px-4 py-3 font-semibold text-[#1F2A44] dark:text-white">Status</th>
                  <th className="px-4 py-3 font-semibold text-[#1F2A44] dark:text-white">Published</th>
                  <th className="px-4 py-3 font-semibold text-[#1F2A44] dark:text-white text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5] dark:divide-slate-700">
                {posts.map((post) => (
                  <tr key={post.id} className="bg-white dark:bg-slate-900/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#1F2A44] dark:text-white">{post.title}</div>
                      <div className="text-xs text-slate-500">/{post.slug}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {blogCategoryLabels[post.category as BlogCategory]}
                    </td>
                    <td className="px-4 py-3">
                      {post.isPublished ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          Published
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {formatDate(post.publishedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/blog/${post.id}/edit`}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#1F2A44] bg-[#1F2A44]/10 hover:bg-[#1F2A44]/20 dark:text-[#FFB957] dark:bg-[#1F2A44]/30 transition-colors"
                        >
                          Edit
                        </Link>
                        <DeletePostButton id={post.id} title={post.title} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
