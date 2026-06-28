"use client";

import { useState } from "react";
import { ReactionBar } from "./ReactionBar";
import { CommentForm } from "./CommentForm";
import type { CommentDTO } from "@/lib/comments";

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function initialOf(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function CommentItem({
  comment,
  postSlug,
  canReply,
  onChanged,
}: {
  comment: CommentDTO;
  postSlug: string;
  canReply: boolean;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [replying, setReplying] = useState(false);

  async function saveEdit(content: string) {
    const res = await fetch(`/api/comments/${comment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to save your edit.");
    }
    setEditing(false);
    onChanged();
  }

  async function submitReply(content: string) {
    const res = await fetch(`/api/blog/${postSlug}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, parentId: comment.id }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to post your reply.");
    }
    setReplying(false);
    onChanged();
  }

  async function remove() {
    if (!confirm("Delete this comment?")) return;
    const res = await fetch(`/api/comments/${comment.id}`, { method: "DELETE" });
    if (res.ok) onChanged();
    else alert("Failed to delete the comment.");
  }

  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-9 h-9 rounded-full bg-[#1F2A44] dark:bg-[#FFB957] text-white dark:text-[#1F2A44] flex items-center justify-center font-semibold text-sm">
        {initialOf(comment.authorName)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="rounded-2xl bg-[#FAF4EF] dark:bg-slate-800/60 px-4 py-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-[#1F2A44] dark:text-white text-sm">
              {comment.authorName}
            </span>
            <span className="text-xs text-slate-500">{formatWhen(comment.createdAt)}</span>
            {comment.edited && <span className="text-xs text-slate-400 italic">(edited)</span>}
          </div>

          {editing ? (
            <div className="mt-2">
              <CommentForm
                onSubmit={saveEdit}
                initialValue={comment.content}
                submitLabel="Save"
                onCancel={() => setEditing(false)}
                autoFocus
                compact
              />
            </div>
          ) : (
            <p className="mt-1 text-slate-700 dark:text-slate-200 text-sm whitespace-pre-wrap break-words">
              {comment.content}
            </p>
          )}
        </div>

        {!editing && (
          <div className="flex items-center gap-3 mt-1.5 pl-1">
            <ReactionBar targetType="comment" targetId={comment.id} summary={comment.reactions} />
            {canReply && (
              <button
                onClick={() => setReplying((v) => !v)}
                className="text-xs font-medium text-slate-500 hover:text-[#1F2A44] dark:hover:text-[#FFB957]"
              >
                Reply
              </button>
            )}
            {comment.canModify && (
              <>
                <button
                  onClick={() => setEditing(true)}
                  className="text-xs font-medium text-slate-500 hover:text-[#1F2A44] dark:hover:text-[#FFB957]"
                >
                  Edit
                </button>
                <button
                  onClick={remove}
                  className="text-xs font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400"
                >
                  Delete
                </button>
              </>
            )}
          </div>
        )}

        {replying && (
          <div className="mt-2">
            <CommentForm
              onSubmit={submitReply}
              submitLabel="Reply"
              placeholder={`Reply to ${comment.authorName}…`}
              onCancel={() => setReplying(false)}
              autoFocus
              compact
            />
          </div>
        )}

        {comment.replies.length > 0 && (
          <div className="mt-3 space-y-3 border-l-2 border-[#E5E5E5] dark:border-slate-700 pl-3">
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                postSlug={postSlug}
                canReply={false}
                onChanged={onChanged}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
