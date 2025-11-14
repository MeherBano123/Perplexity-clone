'use client'

import { useState } from 'react';

export default function Page() {
  const [question, setQuestion] = useState('');
  const [sources, setSources] = useState<any[]>([]);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setAnswer('');
    setSources([]);

    try {
      // Step 1: Get web search sources
      const sourcesResponse = await fetch('/api/getSources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const sourcesData = await sourcesResponse.json();
      setSources(sourcesData.sources);

      // Step 2: Get AI-generated answer with streaming
      const answerResponse = await fetch('/api/getAnswer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          sources: sourcesData.sources,
        }),
      });

      // Handle streaming response
      const reader = answerResponse.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          setAnswer((prev) => prev + chunk);
        }
      }
    } catch (error) {
      console.error('Error:', error);
      setAnswer('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-gray-800 mb-2">
            AI Search Engine
          </h1>
          <p className="text-gray-600">Powered by Groq - Lightning Fast AI</p>
        </div>

        <form onSubmit={handleSubmit} className="mb-8">
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask anything..."
              className="flex-1 px-6 py-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-sm text-lg"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold shadow-md transition-all text-lg"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>

        {/* Answer Section */}
        {answer && (
          <div className="bg-white rounded-xl shadow-lg p-8 mb-6 border border-gray-200">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Answer</h2>
            <p className="text-gray-700 whitespace-pre-wrap leading-relaxed text-lg">
              {answer}
            </p>
          </div>
        )}

        {/* Loading Indicator */}
        {loading && !answer && (
          <div className="bg-white rounded-xl shadow-lg p-8 mb-6 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
              <p className="text-gray-600">Analyzing sources...</p>
            </div>
          </div>
        )}

        {/* Sources Section */}
        {sources.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
            <h2 className="text-2xl font-bold mb-6 text-gray-800">
              Sources ({sources.length})
            </h2>
            <div className="space-y-4">
              {sources.map((source, index) => (
                <a
                  key={index}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-4 border-2 border-gray-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-300 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-semibold text-sm">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <h3 className="font-semibold text-indigo-600 hover:underline text-lg">
                        {source.title}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1 break-all">
                        {source.url}
                      </p>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}