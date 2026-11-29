"use client";

import React from "react";
import { ExternalLink, CheckCircle2 } from "lucide-react";
import type { LessonExternalLink } from "./LessonWorkspaceClient";

interface Props {
  externalLinks: LessonExternalLink[];
  openedIds: string[];
  onOpenLink: (linkId: string) => void;
}

export function ExtraPracticeTab({
  externalLinks,
  openedIds,
  onOpenLink,
}: Props) {
  function handleOpen(link: LessonExternalLink) {
    onOpenLink(link.id);
    window.open(link.url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="max-w-2xl mx-auto py-4 sm:py-8">
      <div className="text-center mb-9">
        <div className="text-5xl mb-3" role="img" aria-label="Rocket">
          🚀
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900">
          Extra Activities
        </h2>
        <p className="text-slate-500 text-sm sm:text-base mt-2">
          Practice more with external resources and communication exercises.
        </p>
      </div>

      {externalLinks.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-100 p-10 text-center text-slate-500 shadow-sm">
          No extra activities attached to this lesson yet.
        </div>
      ) : (
        <div className="space-y-5">
          {externalLinks.map((link, idx) => {
            const isOpened = openedIds.includes(link.id);
            return (
              <div
                key={link.id}
                className="rounded-3xl bg-white p-6 shadow-md border border-slate-100 hover:shadow-lg transition-all"
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-violet-50 text-violet-600 text-xs font-extrabold uppercase tracking-wider">
                    Extra {idx + 1}
                  </span>
                  {isOpened && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed</span>
                    </span>
                  )}
                </div>

                {link.label && (
                  <p className="text-slate-800 font-bold text-base mb-4 leading-snug">
                    {link.label}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => handleOpen(link)}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-purple-500/20 inline-flex items-center justify-center gap-2 transition-all"
                >
                  <span>Open Link</span>
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
