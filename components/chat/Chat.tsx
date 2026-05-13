"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  Button,
  ChatInput,
  ChatMessageList,
  Icon,
  Sidebar,
  SettingsModal,
  useAuth,
} from "@/components";
import {
  API_ROUTES,
  CHAT_DEFAULT_TOP_K,
  HTTP_STATUS_SERVICE_UNAVAILABLE,
  SUGGESTION_PROMPTS,
} from "@/config";
import { useChat } from "@/hooks";
import type { BackendStatus } from "@/types";
import { isMobile } from "@/utils";

export function Chat() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading, signOut, refreshUser } = useAuth();
  const [showSources, setShowSources]     = useState(true);
  const [topK, setTopK]                   = useState(CHAT_DEFAULT_TOP_K);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("loading");
  const [docCount, setDocCount]           = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen]     = useState(() => !isMobile());
  const [settingsOpen, setSettingsOpen]   = useState(false);

  const {
    messages, isLoading, error, sendMessage, clearMessages,
    conversations, activeConversationId, selectConversation,
  } = useChat({ topK });

  useEffect(() => {
    if (!isAuthLoading && !user) {
      void refreshUser();
    }
  }, [isAuthLoading, user, refreshUser]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(API_ROUTES.health);
        if (res.status === HTTP_STATUS_SERVICE_UNAVAILABLE) {
          if (!cancelled) setBackendStatus("offline");
          return;
        }
        const data = (await res.json()) as { status?: string; doc_count?: number };
        if (cancelled) return;
        if (data.status === "offline") {
          setBackendStatus("offline");
        } else if (data.status === "no_index") {
          setBackendStatus("no_index");
          setDocCount(0);
        } else {
          setBackendStatus("ok");
          setDocCount(data.doc_count ?? 0);
        }
      } catch {
        if (!cancelled) setBackendStatus("offline");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const inputDisabled = backendStatus === "offline" || backendStatus === "no_index";
  const chatDisabled  = isAuthLoading;
  const isEmpty       = messages.length === 0;

  const disabledReason =
    backendStatus === "offline"
      ? "Backend is offline"
      : backendStatus === "no_index"
        ? "Knowledge base not indexed."
        : undefined;

  const userLabel = user?.email || user?.name || "Signed in";

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex h-screen bg-rh-dark text-rh-white overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(v => !v)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={(id) => {
          selectConversation(id);
          if (isMobile()) setSidebarOpen(false);
        }}
        onSettingsOpen={() => {
          setSettingsOpen(true);
          if (isMobile()) setSidebarOpen(false);
        }}
      />

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          aria-hidden
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          showSources={showSources}
          onShowSourcesChange={setShowSources}
          topK={topK}
          onTopKChange={setTopK}
          onClear={clearMessages}
          docCount={docCount}
          backendStatus={backendStatus}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <main className="flex flex-col flex-1 overflow-hidden min-w-0 w-full bg-rh-dark">
        <header className="shrink-0 bg-rh-dark px-4 py-4 flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden shrink-0"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Icon name="menu" size="md" />
          </Button>

          <Image
            src="/taxapp.png"
            alt="Taxapp"
            width={200}
            height={56}
            className="h-9 w-auto max-w-[min(200px,45vw)] rounded-sm object-contain object-left shrink-0"
            priority
          />

          <div className="ml-auto flex items-center gap-2">
            <span className="max-w-[180px] truncate text-xs text-rh-cool-gray">{userLabel}</span>
            <Button
              type="button"
              variant="ghost"
              size="small"
              disabled={isAuthLoading}
              onClick={handleSignOut}
            >
              Sign out
            </Button>
          </div>
        </header>

        {error && (
          <div className="shrink-0 bg-red-900/40 border-b border-red-800/60 px-4 py-2 text-sm text-red-300">
            <span>{error}</span>
          </div>
        )}

        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto w-full">
            <div className={`w-full max-w-[760px] mx-auto ${isEmpty ? "min-h-full flex flex-col justify-center px-4 pb-8" : ""}`}>
              {isEmpty ? (
                <div className="flex flex-col items-center text-center w-full">
                  <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-rh-white mb-3 tracking-tight">
                    Welcome to taxapp
                  </h1>
                  <p className="text-rh-warm-gray text-sm max-w-md leading-relaxed mb-8">
                    Ask any US tax question. I&apos;ll answer based strictly on IRS forms,
                    publications, and curated tax scenarios — no guessing.
                  </p>

                  <ChatInput
                    variant="embedded"
                    onSend={sendMessage}
                    isLoading={isLoading}
                    disabled={inputDisabled || chatDisabled}
                    disabledReason={chatDisabled ? "Please sign in to continue." : disabledReason}
                  />

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                    {SUGGESTION_PROMPTS.map((text) => (
                      <Button
                        key={text}
                        type="button"
                        variant="outline"
                        size="small"
                        disabled={inputDisabled || isLoading || chatDisabled}
                        className="h-auto! min-h-0 py-2.5 px-3 text-left font-normal whitespace-normal"
                        onClick={() => sendMessage(text)}
                      >
                        {text}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <ChatMessageList messages={messages} isLoading={isLoading} showSources={showSources} />
              )}
            </div>
          </div>

          {!isEmpty && (
            <div className="w-full max-w-[760px] mx-auto shrink-0">
              <ChatInput
                variant="footer"
                onSend={sendMessage}
                isLoading={isLoading}
                disabled={inputDisabled || chatDisabled}
                disabledReason={chatDisabled ? "Please sign in to continue." : disabledReason}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
