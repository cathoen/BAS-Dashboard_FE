import Profile from "./Profile";

export default function BotMessage({ text }) {
  return (
    <div className="flex items-start gap-3">
      {/* Profile component for bot avatar */}
      <Profile />

      {/* Bot bubble */}
      <div className="bg-gray-200 dark:bg-neutral-700 p-3 rounded-xl max-w-lg">
        <p className="text-sm">{text}</p>
      </div>
    </div>
  );
}
