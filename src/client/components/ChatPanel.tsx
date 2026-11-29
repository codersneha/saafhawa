import { useRef, useState, type ReactElement } from "react";
import type { ChatMessage, Language } from "../../shared/types";
import { messageOf, sendChat, type ChatContext } from "../lib/api";

interface Props {
  context: ChatContext | undefined;
  language: Language;
}

const SUGGESTIONS = [
  "Can my child play outside this evening?",
  "Which mask actually works for smog?",
  "Do indoor plants clean the air?",
];
const MAX_HISTORY = 8;
const MAX_LENGTH = 500;

/** Follow-up questions answered by Gemini with the current reading as context. */
export default function ChatPanel({ context, language }: Props): ReactElement {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const ask = async (text: string): Promise<void> => {
    const question = text.trim();
    if (!question || busy) return;
    const next = [...messages, { role: "user" as const, text: question }].slice(-MAX_HISTORY);
    setMessages(next);
    setDraft("");
    setBusy(true);
    try {
      const { reply } = await sendChat(next, context, language);
      setMessages([...next, { role: "assistant", text: reply }]);
    } catch (error) {
      setMessages([...next, { role: "assistant", text: messageOf(error) }]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  return (
    <section className="card chat" aria-labelledby="chat-title">
      <h2 id="chat-title">Ask SaafHawa</h2>
      <div className="log" role="log" aria-live="polite" aria-relevant="additions">
        {messages.length === 0 && (
          <p className="muted">Ask anything about smog, masks, purifiers or your plan.</p>
        )}
        {messages.map((m, i) => (
          <p key={i} className={`bubble ${m.role}`}>
            <span className="sr-only">{m.role === "user" ? "You: " : "SaafHawa: "}</span>
            {m.text}
          </p>
        ))}
        {busy && <p className="muted">SaafHawa is typing…</p>}
      </div>
      <div className="button-row">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="ghost"
            onClick={() => void ask(s)}
            disabled={busy}
          >
            {s}
          </button>
        ))}
      </div>
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(draft);
        }}
      >
        <label htmlFor="chat-input" className="sr-only">
          Your question
        </label>
        <input
          id="chat-input"
          ref={inputRef}
          value={draft}
          maxLength={MAX_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a question"
        />
        <button type="submit" disabled={busy || !draft.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
