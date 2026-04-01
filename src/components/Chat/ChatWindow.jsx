import { useState, useRef, useEffect } from "react";
import BotMessage from "./BotMessage";
import UserMessage from "./UserMessage";
import ChatInput from "./ChatInput";
import { connect, send, getStompClient } from "../../utils/chat";
import LoadingDots from "./Dots";
import IntroMessage from "./IntroMessage";

export default function ChatWindow({ initialSummary }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef();
 
  useEffect(() => {
    connect((newMessage) => {
      if (newMessage.sender === "BOT") {
        setLoading(false);
        setMessages((prev) => [...prev.slice(0, prev.length - 1), newMessage]);
      } else {
        setMessages((prev) => [...prev, newMessage]);
      }
    });
    return () => {
      const client = getStompClient();
      if (client) {
        client.deactivate();
      }
    };
  }, []);

  // sending user message
  const sendMessage = (text) => {
    if (!text.trim()) return;

    const sendObject = { content: text, sender: "USER" };

    setMessages((prev) => [...prev, sendObject]);

    setMessages((prev) => [...prev, loading]);
    setLoading(true);

    send(sendObject);
  };

  //scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <div className="flex justify-center items-center w-full h-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white px-4">
      <div className="flex flex-col w-full max-w-7xl h-[85vh] relative bg-transparent rounded-xl">
        
        {/*no messages +no summary ->show intro */}
        {messages.length === 0 ? (
          <IntroMessage sendMessage={sendMessage} />
        ) : (
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-3 space-y-4 mb-4"
          >
            {messages.map((msg, index) =>
              msg.sender === "USER" ? (
                <UserMessage key={index} text={msg.content} />
              ) : (
                <BotMessage
                  key={index}
                  text={
                    loading && index === messages.length - 1 ? (
                      <LoadingDots />
                    ) : (
                      msg.content
                    )
                  }
                />
              )
            )}
          </div>
        )}

        {/* chat input */}
        <div className="sticky bottom-0 w-full bg-transparent px-4 py-2">
          <ChatInput onSend={sendMessage} />
        </div>
      </div>
    </div>
  );
}
