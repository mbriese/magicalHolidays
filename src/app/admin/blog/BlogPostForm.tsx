"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { blogCategoryLabels, type BlogCategory } from "@/types";

export type BlogPostFormValues = {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: BlogCategory;
  isPublished: boolean;
};

const EMPTY: BlogPostFormValues = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "GENERAL",
  isPublished: false,
};

export function BlogPostForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: BlogPostFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState<BlogPostFormValues>(initial ?? EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function update<K extends keyof BlogPostFormValues>(
    key: K,
    value: BlogPostFormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!values.title.trim() || !values.content.trim()) {
      setError("Title and content are required.");
      return;
    }

    setSaving(true);
    try {
      const url =
        mode === "create" ? "/api/admin/blog" : `/api/admin/blog/${values.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: values.title,
          slug: values.slug || undefined,
          excerpt: values.excerpt,
          content: values.content,
          category: values.category,
          isPublished: values.isPublished,
        }),
      });

      if (res.ok) {
        router.push("/admin/blog");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to save post.");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <div className="bg-linear-to-r from-[#1F2A44] to-midnight-600 py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/admin/blog"
            className="text-[#BDBDBD] hover:text-[#FFB957] text-sm mb-2 inline-block"
          >
            ← Back to Blog Admin
          </Link>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-white">
            {mode === "create" ? "New Post ✨" : "Edit Post ✏️"}
          </h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Title *
            </label>
            <input
              type="text"
              value={values.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="New Attraction Coming to Tomorrowland"
              className="input-magical w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Slug
            </label>
            <input
              type="text"
              value={values.slug}
              onChange={(e) => update("slug", e.target.value)}
              placeholder="Auto-generated from the title if left blank"
              className="input-magical w-full"
            />
            <p className="mt-1 text-xs text-slate-500">
              The URL path: /blog/<span className="font-mono">{values.slug || "your-title"}</span>
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={values.category}
              onChange={(e) => update("category", e.target.value as BlogCategory)}
              className="input-magical w-full"
            >
              {(Object.keys(blogCategoryLabels) as BlogCategory[]).map((c) => (
                <option key={c} value={c}>
                  {blogCategoryLabels[c]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Excerpt
            </label>
            <textarea
              value={values.excerpt}
              onChange={(e) => update("excerpt", e.target.value)}
              placeholder="Short summary shown on the blog list page."
              rows={2}
              className="input-magical w-full resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Content * <span className="font-normal text-slate-500">(Markdown supported)</span>
            </label>
            <textarea
              value={values.content}
              onChange={(e) => update("content", e.target.value)}
              placeholder={"## A New Era\n\nWrite your post here. Use ## and ### for headings, - for bullets, and **bold** for emphasis."}
              rows={16}
              className="input-magical w-full font-mono text-sm"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={values.isPublished}
              onChange={(e) => update("isPublished", e.target.checked)}
              className="w-4 h-4 rounded border-[#E5E5E5] text-[#1F2A44] focus:ring-[#FFB957]"
            />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Published {values.isPublished ? "(visible on the public blog)" : "(saved as draft)"}
            </span>
          </label>

          <div className="flex gap-3 pt-2">
            <Link href="/admin/blog" className="btn-outline flex-1 text-center">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="btn-magical flex-1 disabled:opacity-50"
            >
              {saving ? "Saving…" : mode === "create" ? "Create Post" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
