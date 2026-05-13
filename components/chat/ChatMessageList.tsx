"use client";

import Image from "next/image";
import { memo, useEffect, useMemo, useRef } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { Icon } from "@/components";
import { MESSAGE_LIST_AUTOSCROLL_DELAY_MS, SOURCES_TEXT_PREVIEW_LENGTH } from "@/config";
import type { Message, Source } from "@/types";

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  showSources: boolean;
}

const mdComponents: Components = {
  h1: ({ children }) => (
    <h1 className="font-serif text-xl  font-semibold text-rh-white mt-5 mb-2   first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-serif text-lg  font-semibold text-rh-white mt-5 mb-2   first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="font-serif text-base font-semibold text-rh-white mt-4 mb-1.5 first:mt-0">{children}</h3>
  ),
  p: ({ children }) => (
    <p className="mb-3 leading-[1.7] last:mb-0">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-rh-white">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="italic text-rh-warm-gray">{children}</em>
  ),
  a: ({ children, href }) => (
    <a className="text-rh-lime underline hover:opacity-80" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="list-disc    pl-5 mb-3 space-y-1 marker:text-rh-cool-gray">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 mb-3 space-y-1 marker:text-rh-cool-gray">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="leading-relaxed pl-1">{children}</li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-3 border-rh-border pl-4 my-3 text-rh-cool-gray italic">{children}</blockquote>
  ),
  hr: () => <hr className="border-rh-border my-5" />,
  code: ({ className, children }) => {
    const isBlock = typeof className === "string" && /language-/.test(className);
    if (!isBlock) {
      return (
        <code className="bg-rh-border/60 text-rh-lime px-1.5 py-0.5 rounded text-[0.85em] font-mono">
          {children}
        </code>
      );
    }
    return (
      <code className={`block text-rh-warm-white ${className ?? ""}`}>{children}</code>
    );
  },
  pre: ({ children }) => (
    <pre className="bg-rh-surface rounded-lg p-4 overflow-x-auto mb-3 text-[0.85rem] leading-relaxed">{children}</pre>
  ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-lg border border-rh-border">
      <table className="w-full text-sm border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-rh-surface-2">{children}</thead>
  ),
  th: ({ children }) => (
    <th className="text-left px-4 py-2.5 font-semibold text-rh-warm-white text-xs uppercase tracking-wider border-b border-rh-border">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-4 py-2.5 text-rh-warm-white border-b border-rh-border/50">{children}</td>
  ),
  tr: ({ children }) => (
    <tr className="even:bg-rh-surface/40 transition-colors">{children}</tr>
  ),
};

const UserBubble = memo(function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[75%] bg-rh-green text-white rounded-[24px] px-4 py-3 text-sm leading-relaxed shadow font-medium">
        {content}
      </div>
    </div>
  );
});

function SourcesPanel({ sources }: { sources: Source[] }) {
  return (
    <details className="mt-2 group">
      <summary className="cursor-pointer text-xs text-rh-lime hover:text-rh-warm-white font-medium list-none flex items-center gap-1 select-none">
        <Icon name="chevron-right" size="sm" className="h-3 w-3 transition-transform group-open:rotate-90" />
        Sources ({sources.length} retrieved)
      </summary>
      <div className="mt-2 space-y-2 border-l-2 border-rh-border pl-3">
        {sources.map((src, i) => {
          const label =
            src.metadata?.file ??
            src.metadata?.form ??
            src.metadata?.publication ??
            `Source ${i + 1}`;
          return (
            <div key={i} className="text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-rh-warm-white truncate">{label}</span>
                <span className="ml-2 shrink-0 text-rh-cool-gray">relevance: {src.score.toFixed(2)}</span>
              </div>
              <p className="text-rh-cool-gray line-clamp-3 leading-relaxed">
                {src.text.length > SOURCES_TEXT_PREVIEW_LENGTH
                  ? src.text.slice(0, SOURCES_TEXT_PREVIEW_LENGTH) + "\u2026"
                  : src.text}
              </p>
              {i < sources.length - 1 && <hr className="mt-2 border-rh-border" />}
            </div>
          );
        })}
      </div>
    </details>
  );
}

interface AssistantBubbleProps {
  content: string;
  sources?: Source[];
  showSources: boolean;
  isStreaming: boolean;
  phaseLabel?: string;
}

const AssistantBubble = memo(function AssistantBubble({
  content,
  sources,
  showSources,
  isStreaming,
  phaseLabel,
}: AssistantBubbleProps) {
  const showPhaseStatus = isStreaming && Boolean(phaseLabel);

  const rendered = useMemo(
    () => <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{content}</ReactMarkdown>,
    [content],
  );

  return (
    <div className="flex gap-6">
      <Image
        src="/favicon.png"
        alt="Taxapp"
        width={28}
        height={28}
        className="shrink-0 mt-1 h-7 w-7 object-cover"
      />
      <div className="flex-1 min-w-0">
        <div>
          {showPhaseStatus && (
            <div className={`py-1 max-w-xs ${content ? "mb-2" : ""}`}>
              <div className="flex items-center gap-2.5 text-xs">
                <span className="h-4 w-4 rounded-full border-2 border-rh-lime border-t-transparent animate-spin" />
                <span className="text-rh-warm-white">{phaseLabel}</span>
              </div>
            </div>
          )}

          {content ? (
            <div className="prose-chat text-sm text-rh-warm-white leading-relaxed">
              {rendered}
            </div>
          ) : (
            isStreaming && !showPhaseStatus && (
              <div className="py-1 max-w-xs">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="h-4 w-4 rounded-full border-2 border-rh-lime border-t-transparent animate-spin" />
                  <span className="text-rh-warm-white">Connecting to assistant</span>
                </div>
              </div>
            )
          )}

          {isStreaming && content && (
            <span className="inline-block h-4 w-0.5 bg-rh-lime animate-pulse ml-0.5 align-text-bottom" />
          )}
        </div>

        {showSources && sources && sources.length > 0 && !isStreaming && (
          <div className="mt-5">
            <SourcesPanel sources={sources} />
          </div>
        )}
      </div>
    </div>
  );
});

export function ChatMessageList({ messages, isLoading, showSources }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  let lastAssistantIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]?.role === "assistant") {
      lastAssistantIndex = i;
      break;
    }
  }

  useEffect(() => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, MESSAGE_LIST_AUTOSCROLL_DELAY_MS);
    return () => {
      if (scrollTimer.current) clearTimeout(scrollTimer.current);
    };
  }, [messages]);

  if (messages.length === 0) return null;

  return (
    <div className="px-4 py-6 space-y-5">
      {messages.map((msg, i) =>
        msg.role === "user" ? (
          <UserBubble key={msg.id} content={msg.content} />
        ) : (
          <AssistantBubble
            key={msg.id}
            content={msg.content}
            sources={msg.sources}
            showSources={showSources}
            isStreaming={isLoading && i === lastAssistantIndex}
            phaseLabel={msg.phaseLabel}
          />
        ),
      )}
      <div ref={bottomRef} />
    </div>
  );
}
