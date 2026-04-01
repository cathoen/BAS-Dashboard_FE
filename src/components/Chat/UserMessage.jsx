export default function UserMessage({ text }) {
  return (
    <div className="flex justify-end">
      <div className="bg-bas-green text-white p-3 rounded-xl max-w-lg">
        <p className="text-sm">{text}</p>
      </div>
    </div>
  );
}