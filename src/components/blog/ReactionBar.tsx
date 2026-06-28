"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { REACTIONS, type ReactionSummary } from "@/lib/reactions";
import type { ReactionType } from "@prisma/client";

export function ReactionBar({
  targetType,
  targetId,
  summary: initial,
}: {
  targetType: "post" | "comment";
  targetId: string;
  summary: ReactionSummary;
}) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [summary, setSummary] = useState<ReactionSummary>(initial);
  const [busy, setBusy] = useState(false);

  async function react(type: ReactionType) {
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          [targetType === "post" ? "postId" : "commentId"]: targetId,
        }),
      });
      if (res.ok) setSummary(await res.json());
    } catch {
      /* ignore transient errors; bar stays as-is */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {REACTIONS.map((r) => {
        const count = summary.counts[r.type] ?? 0;
        const active = summary.userReaction === r.type;
        return (
          <button
            key={r.type}
            type="button"
            onClick={() => react(r.type)}
            disabled={busy}
            title={r.label}
            aria-pressed={active}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm transition-colors disabled:opacity-60 ${
              active
                ? "border-[#FFB957] bg-[#FFB957]/20 text-[#1F2A44] dark:text-[#FFB957]"
                : "border-[#E5E5E5] dark:border-slate-700 hover:bg-[#FAF4EF] dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            <span aria-hidden>{r.emoji}</span>
            {count > 0 && <span className="text-xs font-medium tabular-nums">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
