import { useState, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons";

export default function ChatInput({ onSend }) {
    const [text, setText] = useState("");
    const inputRef = useRef();

    const handleSend = (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onSend(text);
        setText("");
        inputRef.current.focus();
    };

    return (
        <form onSubmit={handleSend} className="relative w-full">
            <input
                type="text"
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type your message..."
                className="
                    w-full rounded-full 
                    border border-gray-300 dark:border-neutral-600 
                    bg-white dark:bg-neutral-700 
                    text-gray-900 dark:text-white 
                    px-4 py-3 pr-14 
                    outline-none 
                    shadow-sm
                    transition
                "
            />

            <button
                type="submit"
                className="
                    absolute right-2 top-1/2 -translate-y-1/2 
                    w-10 h-10 rounded-full 
                    bg-bas-green hover:bg-bas-green-dark 
                    flex items-center justify-center 
                    transition
                "
            >
                <FontAwesomeIcon icon={faArrowUp} className="text-white w-5 h-5" />
            </button>
        </form>
    );
}