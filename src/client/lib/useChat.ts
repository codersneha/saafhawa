/**
 * State for the follow-up chat: the message history, the draft being typed, and sending a
 * question. Only the last few turns are kept and sent, matching the server's history limit.
 */
import { useState } from "react";
import type { ChatMessage, Language } from "../../shared/types";
import { messageOf, sendChat, type ChatContext } from "./api";

/** Turns kept and sent with each question. */
const MAX_HISTORY = 8;

/** What the chat panel needs: the conversation, the draft and a way to ask. */
export interface ChatState {
  messages: ChatMessage[];
  draft: string;
  busy: boolean;
  setDraft: (draft: string) => void;
  /** Sends a question; resolves once the reply (or a readable error) is in the log. */
  ask: (text: string) => Promise<void>;
}

/** Chat history and sending, with errors shown as assistant messages. */
export function useChat(context: ChatContext | undefined, language: Language): ChatState {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const ask = async (text: string): Promise<void> => {
    const question = text.trim();
    if (!question || busy) return;
    const asked: ChatMessage = { role: "user", text: question };
    const next = [...messages, asked].slice(-MAX_HISTORY);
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
    }
  };

  return { messages, draft, busy, setDraft, ask };
}
