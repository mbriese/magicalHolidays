"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { ReactionBar } from "./ReactionBar";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";
import type { CommentDTO } from "@/lib/comments";
import type { ReactionSummary } from "@/lib/reactions";

type EngagementData = {
  postId: string;
  postReactions: ReactionSummary;
  comments: CommentDTO[];
  currentUserId: string | null;
};

function countAll(comments: CommentDTO[]): number {
  return comments.reduce((sum, c) => sum + 1 + c.replies.length, 0);
}

export default function BlogEngagement({ postSlug }: { postSlug: string }) {
  const { status } = useSession();
  const pathname = usePathname();
  const [data, setData] = useState<EngagementData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/blog/${postSlug}/comments`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [postSlug]);

  useEffect(() => {
    load();
  }, [load]);

  async function postComment(content: string) {
    const res = await fetch(`/api/blog/${postSlug}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.error || "Failed to post your comment.");
    }
    await load();
  }

  const total = data ? countAll(data.comments) : 0;

  return (
    <section className="mt-12 pt-8 border-t border-[#E5E5E5] dark:border-slate-700">
      {/* Post reactions */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">
          How did this make you feel?
        </h3>
        {data && <ReactionBar targetType="post" targetId={data.postId} summary={data.postReactions} />}
      </div>

      {/* Comments */}
      <h2 className="font-serif text-2xl font-bold text-[#1F2A44] dark:text-white mb-6">
        Comments {total > 0 && <span className="text-slate-400 font-normal">({total})</span>}
      </h2>

      {status === "authenticated" ? (
        <div className="mb-8">
          <CommentForm onSubmit={postComment} />
        </div>
      ) : (
        <div className="mb-8 rounded-xl border border-[#E5E5E5] dark:border-slate-700 bg-[#FAF4EF] dark:bg-slate-800/40 p-4 text-sm text-slate-600 dark:text-slate-300">
          <a
            href={`/login?callbackUrl=${encodeURIComponent(pathname)}`}
            className="font-semibold text-[#1F2A44] dark:text-[#FFB957] underline"
          >
            Sign in
          </a>{" "}
          to join the conversation, react, and reply.
        </div>
      )}

      {loading ? (
        <p className="text-slate-500 dark:text-slate-400 text-sm">Loading comments…</p>
      ) : total === 0 ? (
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          No comments yet — be the first to share your thoughts!
        </p>
      ) : (
        <div className="space-y-6">
          {data!.comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              postSlug={postSlug}
              canReply={status === "authenticated"}
              onChanged={load}
            />
          ))}
        </div>
      )}
    </section>
  );
}
