/**
 * Follow-up chat about today's reading: the conversation log, suggested questions and the question
 * box. State and sending live in ../lib/useChat.ts.
 */
import { useRef, type ReactElement } from "react";
import type { ChatMessage, Language } from "../../shared/types";
import type { ChatContext } from "../lib/api";
import { useChat } from "../lib/useChat";

interface Props {
  context: ChatContext | undefined;
  language: Language;
}

const SUGGESTIONS = [
  "Can my child play outside this evening?",
  "Which mask actually works for smog?",
  "Do indoor plants clean the air?",
];
const MAX_LENGTH = 500;

/** The conversation so far, announced politely to screen readers as it grows. */
function ChatLog({ messages, busy }: { messages: ChatMessage[]; busy: boolean }): ReactElement {
  return (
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
  );
}

/** Follow-up questions answered by Gemini with the current reading as context. */
export default function ChatPanel({ context, language }: Props): ReactElement {
  const { messages, draft, busy, setDraft, ask } = useChat(context, language);
  const inputRef = useRef<HTMLInputElement>(null);
  const send = (text: string): void => {
    void ask(text).then(() => inputRef.current?.focus());
  };
  return (
    <section className="card chat" aria-labelledby="chat-title">
      <h2 id="chat-title">Ask SaafHawa</h2>
      <ChatLog messages={messages} busy={busy} />
      <div className="button-row">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="ghost" onClick={() => send(s)} disabled={busy}>
            {s}
          </button>
        ))}
      </div>
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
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
