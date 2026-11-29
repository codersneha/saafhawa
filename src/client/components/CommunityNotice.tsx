/**
 * Shows the WhatsApp-ready notice for a housing society or school group, with copy and share
 * buttons.
 */
import { useState, type ReactElement } from "react";
import type { Language } from "../../shared/types";

/** A ready-to-forward message for a housing society or school group. */
export function CommunityNotice({ text, lang }: { text: string; lang: Language }): ReactElement {
  const [copied, setCopied] = useState(false);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section className="card" aria-labelledby="community-title">
      <h2 id="community-title">Share with your community</h2>
      <p className="lead">
        Smog is a shared problem. Forward this to your RWA, building or school group.
      </p>
      <blockquote className="notice" lang={lang}>
        {text}
      </blockquote>
      <div className="button-row">
        <button type="button" className="secondary" onClick={() => void copy()}>
          Copy message
        </button>
        <a
          className="button secondary"
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Share on WhatsApp<span className="sr-only"> (opens in a new tab)</span>
        </a>
        <span role="status" className="hint">
          {copied ? "Copied to clipboard" : ""}
        </span>
      </div>
    </section>
  );
}
