import { useEffect, useRef, useState } from "react";
import BotMessage from "./Chat/BotMessage";
import UserMessage from "./Chat/UserMessage";
import ChatInput from "./Chat/ChatInput";
import { connect, send, getStompClient } from "../utils/chat";
import LoadingDots from "./Chat/Dots";

export default function ChatModal({ isOpen, onClose, messages, setMessages, topic }) {
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef();

  useEffect(() => {
    if (!isOpen) return;

    connect((newMessage) => {
      if (newMessage.sender === "BOT") {
        setLoading(false);
        setMessages((prev) => [
          ...prev.slice(0, prev.length - 1),
          newMessage,
        ]);
      }
    }, topic);

    return () => {
      const client = getStompClient();
      client?.deactivate();
    };
  }, [isOpen]);

  const sendMessage = (text) => {
    if (!text.trim()) return;

    const userMsg = { sender: "USER", content: text };
    setMessages((prev) => [...prev, userMsg, { sender: "BOT", content: "" }]);
    setLoading(true);

    send(userMsg);
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div className="relative bg-white dark:bg-neutral-800 w-full max-w-2xl h-[80vh] rounded-2xl flex flex-col">

        <div className="flex justify-between items-center px-6 py-4 border-b dark:border-neutral-700">
          <h2 className="font-semibold text-2xl">{topic}</h2>
          <button
            onClick={onClose}
            className="bg-transparent text-lg"
          >
            ✕
          </button>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-6 py-4 space-y-4"
        >
          {messages.map((msg, idx) =>
            msg.sender === "USER" ? (
              <UserMessage key={idx} text={msg.content} />
            ) : (
              <BotMessage
                key={idx}
                text={loading && idx === messages.length - 1 ? <LoadingDots /> : msg.content}
              />
            )
          )}
        </div>

        <div className="px-6 py-3 border-t dark:border-neutral-700">
          <ChatInput onSend={sendMessage} />
        </div>
      </div>
    </div>
  );
}
