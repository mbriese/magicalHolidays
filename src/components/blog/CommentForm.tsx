"use client";

import { useState } from "react";

export function CommentForm({
  onSubmit,
  initialValue = "",
  submitLabel = "Post Comment",
  placeholder = "Share your thoughts…",
  onCancel,
  autoFocus = false,
  compact = false,
}: {
  onSubmit: (content: string) => Promise<void>;
  initialValue?: string;
  submitLabel?: string;
  placeholder?: string;
  onCancel?: () => void;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const content = value.trim();
    if (!content) {
      setError("Comment cannot be empty.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await onSubmit(content);
      setValue("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        rows={compact ? 2 : 3}
        autoFocus={autoFocus}
        maxLength={2000}
        className="input-magical w-full resize-y"
      />
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex items-center gap-2">
        <button type="submit" disabled={submitting} className="btn-magical text-sm py-1.5 px-4 disabled:opacity-50">
          {submitting ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-sm py-1.5 px-4 rounded-xl font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
