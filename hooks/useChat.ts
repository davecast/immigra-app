"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  API_ROUTES,
  CHAT_HISTORY_WINDOW,
  CONVERSATION_TITLE_PREVIEW_LENGTH,
} from "@/config";
import type {
  Conversation,
  HistoryEntry,
  Message,
  Source,
} from "@/types";
import { uid } from "@/utils";

interface UseChatOptions {
  topK: number;
}

interface UseChatReturn {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (text: string) => Promise<void>;
  clearMessages: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  selectConversation: (id: string) => void;
}

type ChatStreamEvent =
  | { type: "phase";   label: string }
  | { type: "text";    content: string }
  | { type: "sources"; sources: Source[] }
  | { type: "done" }
  | { type: "error";   message: string };

const PHASE_LABEL_CONNECTING = "Connecting to assistant";
const ERROR_MESSAGE_GENERIC  = "Sorry, an error occurred. Please try again.";

function deriveConversationTitle(text: string): string {
  return text.length > CONVERSATION_TITLE_PREVIEW_LENGTH
    ? text.slice(0, CONVERSATION_TITLE_PREVIEW_LENGTH) + "\u2026"
    : text;
}

export function useChat({ topK }: UseChatOptions): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const historyRef       = useRef<HistoryEntry[]>([]);
  const activeIdRef      = useRef<string | null>(null);
  const isLoadingRef     = useRef(false);
  const conversationsRef = useRef<Conversation[]>([]);

  useEffect(() => { isLoadingRef.current     = isLoading; },             [isLoading]);
  useEffect(() => { activeIdRef.current      = activeConversationId; },  [activeConversationId]);
  useEffect(() => { conversationsRef.current = conversations; },         [conversations]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    historyRef.current = [];
    setActiveConversationId(null);
  }, []);

  const selectConversation = useCallback((id: string) => {
    const target = conversationsRef.current.find(c => c.id === id);
    if (!target) return;
    setMessages(target.messages);
    historyRef.current = [...target.history];
    setActiveConversationId(id);
    setError(null);
  }, []);

  const sendMessage = useCallback(async (text: string): Promise<void> => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (isLoadingRef.current) return;

    let conversationId = activeIdRef.current;
    if (!conversationId) {
      conversationId = uid();
      const newConv: Conversation = {
        id: conversationId,
        title: deriveConversationTitle(trimmed),
        messages: [],
        history: [],
      };
      setConversations(prev => [newConv, ...prev]);
      setActiveConversationId(conversationId);
      activeIdRef.current = conversationId;
    }

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content: trimmed,
    };
    const assistantId = uid();
    const assistantPlaceholder: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      phaseLabel: PHASE_LABEL_CONNECTING,
    };

    setMessages(prev => [...prev, userMsg, assistantPlaceholder]);
    setIsLoading(true);
    isLoadingRef.current = true;
    setError(null);

    let fullAnswer = "";
    let collectedSources: Source[] | undefined;
    let streamError: Error | null = null;

    const patchAssistant = (patch: Partial<Message>): void => {
      setMessages(prev =>
        prev.map(m => (m.id === assistantId ? { ...m, ...patch } : m)),
      );
    };

    const consumeEvent = (event: ChatStreamEvent): void => {
      switch (event.type) {
        case "phase":
          patchAssistant({ phaseLabel: event.label });
          return;
        case "text":
          fullAnswer += event.content;
          patchAssistant({ content: fullAnswer });
          return;
        case "sources":
          collectedSources = event.sources;
          return;
        case "done":
          return;
        case "error":
          throw new Error(event.message);
      }
    };

    // SSE parser per data-models §3.2.
    const drainLine = (rawLine: string): void => {
      const line = rawLine.trimStart();
      if (!line.startsWith("data:")) return;
      const payload = line.slice("data:".length).trim();
      if (!payload) return;
      let parsed: ChatStreamEvent;
      try {
        parsed = JSON.parse(payload) as ChatStreamEvent;
      } catch {
        return;
      }
      consumeEvent(parsed);
    };

    try {
      const res = await fetch(API_ROUTES.chat, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          message: trimmed,
          history: historyRef.current.slice(-CHAT_HISTORY_WINDOW),
          top_k: topK,
        }),
      });

      if (!res.ok || !res.body) {
        let message = "Could not reach the chat service.";
        try {
          const data = (await res.json()) as { error?: string };
          if (data?.error) message = data.error;
        } catch {
          // keep default
        }
        throw new Error(message);
      }

      const reader  = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) drainLine(part);
      }

      if (buffer.length > 0) {
        drainLine(buffer);
      }
    } catch (err) {
      streamError = err instanceof Error ? err : new Error("Stream error");
    }

    if (streamError) {
      setError(streamError.message);
      patchAssistant({
        content: ERROR_MESSAGE_GENERIC,
        phaseLabel: undefined,
        sources: undefined,
      });
    } else {
      patchAssistant({
        content: fullAnswer,
        phaseLabel: undefined,
        sources: collectedSources,
      });

      const finalAssistantMsg: Message = {
        id: assistantId,
        role: "assistant",
        content: fullAnswer,
        sources: collectedSources,
      };
      const userEntry:      HistoryEntry = { role: "user",      content: trimmed    };
      const assistantEntry: HistoryEntry = { role: "assistant", content: fullAnswer };

      historyRef.current = [...historyRef.current, userEntry, assistantEntry];

      setConversations(prev =>
        prev.map(c =>
          c.id === conversationId
            ? {
                ...c,
                messages: [...c.messages, userMsg, finalAssistantMsg],
                history:  [...c.history,  userEntry, assistantEntry],
              }
            : c,
        ),
      );
    }

    setIsLoading(false);
    isLoadingRef.current = false;
  }, [topK]);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    conversations,
    activeConversationId,
    selectConversation,
  };
}
