import React, { useState, useRef, useEffect } from "react";
import aiService from "../../services/aiService";
import useLogger from "../../hooks/useLogger";

/**
 * FloatingChatWidget — Bottom-right floating AI chat bubble.
 * 100% Mobile Responsive (<768px viewports) with iOS zoom-prevention.
 */
const FloatingChatWidget = () => {
  const logger = useLogger("FloatingChatWidget");
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [messages, loading, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    const userMsg = { role: "user", content: query.trim() };
    setMessages((prev) => [...prev, userMsg]);
    const sentQuery = query.trim();
    setQuery("");
    setLoading(true);
    setError("");

    logger.info("AI chat query sent", { length: sentQuery.length });

    try {
      const data = await aiService.sendChatMessage(sentQuery);
      if (data?.answer) {
        setMessages((prev) => [...prev, { role: "ai", content: data.answer }]);
      } else {
        setError("AI returned an empty response.");
      }
    } catch (err) {
      logger.error("AI chat error", err.message);
      const msg = err?.response?.data?.error?.message || "Failed to reach AI. Check connection.";
      setError(msg);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setError("");
    aiService.resetSession();
    inputRef.current?.focus();
  };

  const suggestions = [
    "Show financial summary for 2024",
    "Who are the top contributors?",
    "Total expenses this year",
  ];

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          id="floating-chat-trigger"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-sky-600 hover:bg-sky-700 text-white shadow-xl shadow-sky-600/30 flex items-center justify-center text-xl sm:text-2xl transition-all duration-200 hover:scale-110 active:scale-95"
          title="Ask AI Assistant"
        >
          💬
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-emerald-400 rounded-full border-2 border-white animate-pulse" />
        </button>
      )}

      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-40 sm:hidden"
        />
      )}

      {/* Expanded Chat Panel */}
      {isOpen && (
        <div className="fixed inset-x-2 bottom-2 top-14 sm:top-auto sm:bottom-6 sm:right-6 sm:left-auto sm:w-[380px] sm:h-[520px] max-h-[calc(100vh-4.5rem)] z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">

          {/* Panel Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-sky-600 text-white shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">🤖</span>
              <div>
                <p className="text-sm font-bold leading-tight">Finance AI</p>
                <p className="text-[10px] text-sky-200">Powered by LangGraph</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleNewChat}
                className="text-xs text-sky-200 hover:text-white px-2.5 py-1 rounded-md hover:bg-sky-500 transition font-semibold"
                title="New Chat"
              >
                + New
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-sky-500 transition text-base leading-none"
                title="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50">
            {messages.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-3 py-6">
                <div className="text-4xl">💬</div>
                <p className="text-slate-500 text-xs max-w-[240px] leading-relaxed">
                  Ask about income summaries, expense breakdown, top contributors, or any society finance question.
                </p>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => { setQuery(s); inputRef.current?.focus(); }}
                      className="text-[11px] bg-white hover:bg-sky-50 border border-slate-200 text-slate-600 px-3 py-1.5 rounded-full transition"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`px-3 py-2 rounded-xl max-w-[85%] text-xs whitespace-pre-wrap break-words shadow-sm ${
                    msg.role === "user"
                      ? "bg-sky-600 text-white rounded-br-sm"
                      : "bg-white text-slate-800 rounded-bl-sm border border-slate-200"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 text-slate-500 px-3 py-2 rounded-xl rounded-bl-sm text-xs flex items-center gap-2">
                  <span className="flex gap-0.5">
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </span>
                  Thinking...
                </div>
              </div>
            )}

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-600 text-[11px] rounded-lg px-3 py-2 text-center">
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar — text-base sm:text-xs prevents iOS auto-zoom */}
          <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex gap-2 shrink-0">
            <input
              ref={inputRef}
              id="floating-chat-input"
              className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2.5 text-base sm:text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-200 transition"
              placeholder="Ask about finances..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={loading}
            />
            <button
              id="floating-chat-send"
              type="submit"
              disabled={loading || !query.trim()}
              className="bg-sky-600 hover:bg-sky-700 disabled:opacity-40 px-3.5 py-2.5 rounded-lg text-white text-xs font-bold transition shrink-0"
            >
              {loading ? "⏳" : "Send"}
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default FloatingChatWidget;
