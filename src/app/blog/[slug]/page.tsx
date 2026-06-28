"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { blogCategoryLabels, type BlogCategory } from "@/types";

type BlogPostDetail = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: BlogCategory;
  publishedAt: string | null;
  authorName: string | null;
};

const categoryColors: Record<string, string> = {
  PARK_UPDATE: "bg-[#1F2A44]/10 text-[#1F2A44] dark:bg-[#1F2A44]/30 dark:text-[#FFB957]",
  HOLIDAY_EVENT: "bg-[#FFB957]/20 text-[#1F2A44] dark:bg-[#FFB957]/30 dark:text-[#FFB957]",
  GENERAL: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300",
  TIP: "bg-[#A7D2B7]/30 text-[#1F2A44] dark:bg-[#A7D2B7]/20 dark:text-[#A7D2B7]",
};

// Styling for rendered markdown so it matches the rest of the site.
const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="text-3xl font-serif font-bold text-[#1F2A44] dark:text-white mt-10 mb-4">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-2xl font-serif font-bold text-[#1F2A44] dark:text-white mt-10 mb-4">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-xl font-serif font-bold text-[#1F2A44] dark:text-white mt-8 mb-4">{children}</h3>
  ),
  p: ({ children }) => <p className="mb-4 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="list-disc pl-6 mb-4 space-y-2">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-6 mb-4 space-y-2">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-[#1F2A44] dark:text-white">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ href, children }) => (
    <a
      href={href}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      className="text-[#1F2A44] dark:text-[#FFB957] font-medium underline hover:text-[#FFB957]"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-[#FFB957] pl-4 italic text-slate-600 dark:text-slate-400 my-6">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-sm font-mono">
      {children}
    </code>
  ),
  hr: () => <hr className="my-8 border-[#E5E5E5] dark:border-slate-700" />,
};

export default function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    fetch(`/api/blog/${slug}`)
      .then((res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => setPost(data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="animate-fade-in max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-slate-500 dark:text-slate-400">
        <span className="text-4xl mb-4 block animate-pulse">📰</span>
        Loading article…
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="animate-fade-in max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <span className="text-6xl mb-6 block">🔍</span>
        <h1 className="font-serif text-2xl font-bold text-[#1F2A44] dark:text-white mb-3">
          Article Not Found
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          This post may have been moved or unpublished.
        </p>
        <a href="/blog" className="btn-magical">
          Back to News &amp; Updates
        </a>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="bg-linear-to-r from-[#1F2A44] to-midnight-600 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <a
            href="/blog"
            className="text-[#BDBDBD] hover:text-[#FFB957] text-sm mb-4 inline-block"
          >
            ← Back to News &amp; Updates
          </a>
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-4 ${categoryColors[post.category]}`}
          >
            {blogCategoryLabels[post.category]}
          </span>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-white mb-4">
            {post.title}
          </h1>
          <p className="text-[#E5E5E5] text-sm">
            {post.publishedAt && `Published on ${formatDate(post.publishedAt)}`}
            {post.authorName ? ` · by ${post.authorName}` : ""}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Article Content */}
        <article className="max-w-none">
          <div className="text-slate-600 dark:text-slate-300 leading-relaxed">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {post.content}
            </ReactMarkdown>
          </div>
        </article>

        {/* Share & Actions */}
        <div className="mt-12 pt-8 border-t border-[#E5E5E5] dark:border-slate-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                Found this helpful?
              </p>
              <div className="flex gap-2">
                <button className="px-4 py-2 rounded-lg bg-[#1F2A44]/10 text-[#1F2A44] hover:bg-[#1F2A44]/20 dark:bg-[#1F2A44]/30 dark:text-[#FFB957] text-sm font-medium transition-colors">
                  👍 Helpful
                </button>
                <button className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 text-sm font-medium transition-colors">
                  Share
                </button>
              </div>
            </div>
            <a href="/blog" className="btn-outline text-sm py-2 px-4">
              More Articles
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
