import { useState, useRef, useCallback } from 'react';
import type { Message } from '../services/api';
import { streamChat } from '../services/api';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  streaming?: boolean;
  error?: string;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (text: string, providerId: string, model: string, apiKey: string, customPrompt?: string) => {
      if (!text.trim() || !apiKey) return;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: text,
      };

      const assistantId = crypto.randomUUID();
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        streaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setLoading(true);
      setStreamingId(assistantId);

      const apiMessages: Message[] = messages
        .filter((m) => !m.streaming && !m.error)
        .map((m) => ({ role: m.role, content: m.content }));
      apiMessages.push({ role: 'user', content: text });

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamChat(apiMessages, apiKey, providerId, model, {
          onToken: (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + token }
                  : m,
              ),
            );
          },
          onDone: () => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, streaming: false } : m,
              ),
            );
            setLoading(false);
            setStreamingId(null);
          },
          onError: (err) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, streaming: false, error: err.message }
                  : m,
              ),
            );
            setLoading(false);
            setStreamingId(null);
          },
        }, controller.signal, customPrompt);
      } catch {
        // handled inside streamChat
      }
    },
    [messages],
  );

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const removeMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  return {
    messages,
    loading,
    streamingId,
    sendMessage,
    stopGeneration,
    clearMessages,
    removeMessage,
  };
}
