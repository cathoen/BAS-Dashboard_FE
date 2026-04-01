import botIcon from "../../assets/bot.svg";

export default function Profile() {
  return (
    <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-neutral-700 flex items-center justify-center overflow-hidden">
        <img
            src={botIcon}
            alt="Bot Avatar"
            className="w-6 h-6"
        />
    </div>
  );
}