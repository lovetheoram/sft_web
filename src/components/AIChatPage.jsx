// import React, { useState } from "react";
// import axios from "axios";
// import { API_BASE_URL } from "../api";

// const AIChatPage = () => {
//   const [query, setQuery] = useState("");
//   const [messages, setMessages] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   const handleSend = async (e) => {
//     e.preventDefault();
//     if (!query.trim()) return;

//     const userMessage = { role: "user", content: query };
//     setMessages((prev) => [...prev, userMessage]);
//     setQuery("");
//     setLoading(true);
//     setError("");

//     try {
//       const accessToken = localStorage.getItem("accessToken");

//       const response = await axios.post(
//         `${API_BASE_URL}/api/ai/chat/`,
//         { query },
//         {
//           headers: {
//             Authorization: `Bearer ${accessToken}`,
//           },
//         }
//       );

//       const aiMessage = {
//         role: "ai",
//         content: response.data.answer,
//       };

//       setMessages((prev) => [...prev, aiMessage]);
//     } catch (err) {
//       setError("❌ Failed to get AI response");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="w-full h-screen bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center px-4">
//       <div className="bg-white rounded-2xl shadow-lg w-full max-w-2xl flex flex-col h-[90vh]">

//         {/* Header */}
//         <div className="p-4 border-b">
//           <h2 className="text-2xl font-bold text-center text-indigo-700">
//             🤖 Finance AI Assistant
//           </h2>
//         </div>

//         {/* Messages */}
//         <div className="flex-1 overflow-y-auto p-4 space-y-4">
//           {messages.length === 0 && (
//             <p className="text-gray-500 text-center">
//               Ask anything about expenses, planning, or reminders.
//             </p>
//           )}

//           {messages.map((msg, idx) => (
//             <div
//               key={idx}
//               className={`flex ${
//                 msg.role === "user" ? "justify-end" : "justify-start"
//               }`}
//             >
//               <div
//                 className={`px-4 py-2 rounded-xl max-w-[75%] text-sm whitespace-pre-wrap ${
//                   msg.role === "user"
//                     ? "bg-indigo-600 text-white"
//                     : "bg-gray-100 text-gray-800"
//                 }`}
//               >
//                 {msg.content}
//               </div>
//             </div>
//           ))}

//           {loading && (
//             <p className="text-sm text-gray-400">AI is thinking...</p>
//           )}

//           {error && (
//             <p className="text-sm text-red-600">{error}</p>
//           )}
//         </div>

//         {/* Input */}
//         <form
//           onSubmit={handleSend}
//           className="p-4 border-t flex gap-2"
//         >
//           <input
//             className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-indigo-400"
//             placeholder="Type your question..."
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//           />
//           <button
//             type="submit"
//             className="bg-indigo-600 px-6 py-2 rounded-lg text-white font-semibold hover:bg-indigo-700 transition"
//           >
//             Send
//           </button>
//         </form>

//       </div>
//     </div>
//   );
// };

// export default AIChatPage;



import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../api";

const AIChatPage = () => {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    const userMessage = { role: "user", content: query };
    setMessages((prev) => [...prev, userMessage]);
    setQuery("");
    setLoading(true);
    setError("");

    try {
      const accessToken = localStorage.getItem("accessToken");

      const response = await axios.post(
        `${API_BASE_URL}/api/ai/chat/`,
        { query },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data && response.data.answer) {
        const aiMessage = {
          role: "ai",
          content: response.data.answer,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        setError("❌ AI did not return any response.");
      }
    } catch (err) {
      console.error(err);
      setError("❌ Failed to get AI response");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-screen bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-2xl flex flex-col h-[90vh]">

        {/* Header */}
        <div className="p-4 border-b">
          <h2 className="text-2xl font-bold text-center text-indigo-700">
            🤖 Finance AI Assistant
          </h2>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && !loading && (
            <p className="text-gray-500 text-center">
              Ask anything about expenses, planning, or reminders.
            </p>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`px-4 py-2 rounded-xl max-w-[75%] text-sm whitespace-pre-wrap break-words ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <p className="text-sm text-gray-400">🤖 AI is thinking...</p>
          )}

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t flex gap-2">
          <input
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-black focus:outline-none focus:ring-2 focus:ring-indigo-400"
            placeholder="Type your question..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                handleSend(e);
              }
            }}
            disabled={loading}
          />
          <button
            type="submit"
            className={`bg-indigo-600 px-6 py-2 rounded-lg text-white font-semibold hover:bg-indigo-700 transition ${
              loading ? "opacity-50 cursor-not-allowed" : ""
            }`}
            disabled={loading}
          >
            Send
          </button>
        </form>

      </div>
    </div>
  );
};

export default AIChatPage;
