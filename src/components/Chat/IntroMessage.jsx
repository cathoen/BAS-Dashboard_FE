export default function ({sendMessage}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6 text-6xl">🤖</div>

        <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Welcome to Your AI Assistant
        </h1>

        <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
          I'm here to help you analyze your sales data, generate business
          insights, and provide recommendations to improve your performance. Ask
          me about:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="flex items-start space-x-3 p-4 rounded-lg bg-white dark:bg-neutral-800 shadow-sm">
            <span className="text-blue-500 mt-1">📊</span>
            <div className="text-left">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Sales Analysis
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Get insights on monthly performance
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-4 rounded-lg bg-white dark:bg-neutral-800 shadow-sm">
            <span className="text-green-500 mt-1">💡</span>
            <div className="text-left">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Business Insights
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Identify trends and opportunities
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-4 rounded-lg bg-white dark:bg-neutral-800 shadow-sm">
            <span className="text-purple-500 mt-1">🚀</span>
            <div className="text-left">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Performance Tips
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Actionable recommendations
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-4 rounded-lg bg-white dark:bg-neutral-800 shadow-sm">
            <span className="text-orange-500 mt-1">📈</span>
            <div className="text-left">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Data Reports
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Summarize your business metrics
              </p>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
          <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-3">
            Try asking me:
          </h3>
          <div className="flex flex-wrap gap-2 justify-center">
            {[
              "Summarize October sales performance",
              "Who were the top performers last month?",
              "Give me insights on revenue trends",
              "What recommendations do you have?",
            ].map((prompt, index) => (
              <button
                key={index}
                onClick={() => sendMessage(prompt)}
                className="px-4 py-2 text-sm bg-white dark:bg-neutral-800 border border-blue-200 dark:border-blue-700 rounded-full text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
