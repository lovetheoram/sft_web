import React, { useState, useRef, useEffect } from 'react';
import aiService from '../services/aiService';
import useLogger from '../hooks/useLogger';

const AIChatPage = () => {
  const logger = useLogger('AIChatPage');
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    const userMessage = { role: 'user', content: query.trim() };
    setMessages((prev) => [...prev, userMessage]);
    const sentQuery = query.trim();
    setQuery('');
    setLoading(true);
    setError('');

    logger.info('Sending AI query', { length: sentQuery.length });

    try {
      // Uses aiService.sendChatMessage — BUGFIX: sends {query} not {message}
      const data = await aiService.sendChatMessage(sentQuery);

      if (data?.answer) {
        setMessages((prev) => [...prev, { role: 'ai', content: data.answer }]);
        logger.info('AI response received');
      } else {
        setError('⚠️ AI returned an empty response. Please try again.');
      }
    } catch (err) {
      logger.error('AI chat error', err.message);
      const msg =
        err?.response?.data?.error?.message ||
        'Failed to get AI response. Please check your connection.';
      setError(`❌ ${msg}`);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setError('');
    aiService.resetSession();
    logger.info('New chat session started');
    inputRef.current?.focus();
  };

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-purple-600 via-indigo-700 to-blue-800 flex items-center justify-center px-4 py-6">
      <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col h-[88vh]">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/15">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500/30 rounded-xl flex items-center justify-center text-2xl">
              🤖
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">Finance AI Assistant</h2>
              <p className="text-xs text-white/50">Powered by LangGraph · Ask about income, expenses & more</p>
            </div>
          </div>
          <button
            onClick={handleNewChat}
            title="Start new conversation"
            className="text-xs text-white/60 hover:text-white border border-white/20 hover:border-white/40 px-3 py-1.5 rounded-lg transition-all"
          >
            + New Chat
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/20">
          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-10">
              <div className="text-6xl">💬</div>
              <p className="text-white/60 text-sm max-w-xs leading-relaxed">
                Ask anything about your society finances — income summaries, expense breakdown, top contributors, and more.
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {[
                  'Show financial summary for 2024',
                  'Who are the top contributors?',
                  'Total expenses this year',
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => {
                      setQuery(suggestion);
                      inputRef.current?.focus();
                    }}
                    className="text-xs bg-white/10 hover:bg-white/20 border border-white/20 text-white/80 px-3 py-1.5 rounded-full transition-all"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`px-4 py-3 rounded-2xl max-w-[80%] text-sm whitespace-pre-wrap break-words shadow-md ${
                  msg.role === 'user'
                    ? 'bg-indigo-500 text-white rounded-br-sm'
                    : 'bg-white/15 text-white/90 rounded-bl-sm border border-white/10'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white/15 border border-white/10 text-white/70 px-4 py-3 rounded-2xl rounded-bl-sm text-sm flex items-center gap-2">
                <span className="flex gap-1">
                  <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
                AI is thinking...
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-500/20 border border-red-400/30 text-red-200 text-sm rounded-xl px-4 py-3 text-center">
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t border-white/15 flex gap-3">
          <input
            ref={inputRef}
            id="ai-chat-input"
            className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition text-sm"
            placeholder="Ask about expenses, income, or society finances..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) handleSend(e);
            }}
            disabled={loading}
          />
          <button
            id="ai-chat-send"
            type="submit"
            disabled={loading || !query.trim()}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-3 rounded-xl text-white font-semibold transition-all shadow-lg text-sm"
          >
            {loading ? '⏳' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AIChatPage;
