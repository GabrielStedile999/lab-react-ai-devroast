"use client";

import { useEffect, useRef, useState } from "react";

interface ShareRoastActionProps {
  shareSlug: string;
}

export function buildShareRoastUrl(shareSlug: string, origin: string) {
  return new URL(`/share/${shareSlug}`, origin).toString();
}

export function ShareRoastAction({ shareSlug }: ShareRoastActionProps) {
  const [copyFeedback, setCopyFeedback] = useState<"idle" | "copied">("idle");
  const [manualCopyUrl, setManualCopyUrl] = useState<string | null>(null);
  const manualCopyInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!manualCopyUrl) {
      return;
    }

    manualCopyInputRef.current?.focus();
    manualCopyInputRef.current?.select();
  }, [manualCopyUrl]);

  async function handleShareClick() {
    const shareUrl = buildShareRoastUrl(shareSlug, window.location.origin);

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }

      await navigator.clipboard.writeText(shareUrl);
      setManualCopyUrl(null);
      setCopyFeedback("copied");
    } catch {
      setCopyFeedback("idle");
      setManualCopyUrl(shareUrl);
    }
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap border border-[#2A2A2A] bg-transparent px-4 py-2 text-xs font-normal text-[#FAFAFA] transition-colors hover:border-[#3A3A3A] hover:bg-[#111111] [font-family:var(--font-jetbrains-mono)]"
        onClick={() => {
          void handleShareClick();
        }}
        type="button"
      >
        $ share_roast
      </button>

      <div aria-live="polite" className="flex flex-col items-start gap-2">
        {copyFeedback === "copied" ? (
          <span className="text-xs text-[#10B981] [font-family:var(--font-jetbrains-mono)]">
            link_copied
          </span>
        ) : null}

        {manualCopyUrl ? (
          <div className="flex w-full max-w-xl flex-col gap-2">
            <span className="text-xs text-[#A1A1AA] [font-family:var(--font-jetbrains-mono)]">
              copy_this_link
            </span>
            <input
              className="w-full border border-[#2A2A2A] bg-[#050505] px-3 py-2 text-xs text-[#FAFAFA] outline-none [font-family:var(--font-jetbrains-mono)]"
              readOnly
              ref={manualCopyInputRef}
              value={manualCopyUrl}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
