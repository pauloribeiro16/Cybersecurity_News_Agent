import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { marked } from 'marked';
import { analyzeNews } from './services/geminiService';
import { Source } from './types';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';

type NewsResult = {
  id: string;
  timestamp: string;
  title: string;
  summary: string;
  sources: Source[];
  topic: string;
};

const NEWS_TOPICS = {
  GERAL: "General",
  AI: "AI & Security",
  CYBERCRIME: "Cybercrime",
  INCIDENTS: "Major Incidents",
  VULNERABILITIES: "Vulnerabilities",
};

function App() {
  const [history, setHistory] = useState<NewsResult[]>([]);
  const [currentResult, setCurrentResult] = useState<NewsResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>(NEWS_TOPICS.GERAL);

  const handleAnalyze = useCallback(async (topic: string) => {
    setIsLoading(true);
    setError(null);
    setCurrentResult(null);

    try {
      const result = await analyzeNews(topic);
      setCurrentResult(result);
      setHistory(prevHistory => [result, ...prevHistory]);
    } catch (e) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('An unknown error occurred while communicating with the API.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const processAndRenderSummary = (summary: string) => {
    const rawMarkup = marked.parse(summary) as string;
    const processedMarkup = rawMarkup.replace(/\[(\d+)]/g, (match, number) => {
      const sourceIndex = parseInt(number, 10) - 1;
      if (currentResult && currentResult.sources[sourceIndex]) {
        return `<a href="#source-${sourceIndex}" class="inline-block bg-indigo-800 text-indigo-200 rounded-full w-5 h-5 text-xs text-center leading-5 font-bold no-underline hover:bg-indigo-700" title="Go to source ${number}">${number}</a>`;
      }
      return match;
    });
    return { __html: processedMarkup };
  };

  const renderedSummary = useMemo(() => {
    if (currentResult?.summary) {
      return processAndRenderSummary(currentResult.summary);
    }
    return { __html: '' };
  }, [currentResult]);

  return (
    <div className="bg-slate-900 min-h-screen text-slate-200 font-sans">
      <div className="container mx-auto p-4 md:p-8 flex flex-col lg:flex-row gap-8">
        
        {/* History Panel */}
        <aside className="lg:w-1/4 w-full lg:sticky lg:top-8 self-start">
          <div className="bg-slate-800 p-4 rounded-xl shadow-lg">
            <h2 className="text-xl font-bold text-indigo-400 mb-4 border-b border-slate-700 pb-2">History</h2>
            {history.length > 0 ? (
              <ul className="space-y-2 max-h-96 overflow-y-auto">
                {history.map(item => (
                  <li key={item.id}>
                    <button
                      onClick={() => setCurrentResult(item)}
                      className={`w-full text-left p-3 rounded-lg transition ${currentResult?.id === item.id ? 'bg-indigo-900/50' : 'bg-slate-700 hover:bg-slate-600'}`}
                    >
                      <span className={`block text-xs font-semibold px-2 py-0.5 rounded-full mb-1 w-fit ${
                          item.topic === NEWS_TOPICS.AI ? 'bg-purple-500' :
                          item.topic === NEWS_TOPICS.CYBERCRIME ? 'bg-red-500' :
                          item.topic === NEWS_TOPICS.INCIDENTS ? 'bg-orange-500' :
                          item.topic === NEWS_TOPICS.VULNERABILITIES ? 'bg-yellow-500' : 'bg-indigo-500'
                        }`}>{item.topic}</span>
                      <p className="font-semibold text-slate-200">{item.title}</p>
                      <p className="text-xs text-slate-400">{item.timestamp}</p>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 text-sm">No summaries generated yet.</p>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-grow">
          <header className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-extrabold text-indigo-400">
              Cybersecurity Agent
            </h1>
            <p className="text-slate-400 mt-2 text-lg">
              Your daily brief on the world of digital security.
            </p>
          </header>

          <div className="bg-slate-800 p-6 rounded-xl shadow-lg mb-8">
             <div className="mb-4">
              <h2 className="text-lg font-semibold text-slate-300">Select a topic:</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.values(NEWS_TOPICS).map(topic => (
                <button
                  key={topic}
                  onClick={() => setSelectedTopic(topic)}
                  className={`px-4 py-2 text-sm font-semibold rounded-full transition ${
                    selectedTopic === topic 
                      ? 'bg-indigo-600 text-white shadow-md' 
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
            <button
              onClick={() => handleAnalyze(selectedTopic)}
              disabled={isLoading}
              className="mt-6 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-transform transform hover:scale-105 disabled:bg-slate-600 disabled:cursor-not-allowed disabled:scale-100 flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" /></svg>
              {isLoading ? 'Searching for news...' : `Search for ${selectedTopic}`}
            </button>
          </div>
          
          <div className="mt-8">
            {isLoading && <LoadingSpinner />}
            {error && <ErrorMessage message={error} />}
            {currentResult && (
              <div className="bg-slate-800 p-6 rounded-xl shadow-lg animate-fade-in">
                <h2 className="text-3xl md:text-4xl font-bold text-indigo-400 mb-4">{currentResult.title}</h2>
                <div 
                  className="prose prose-invert max-w-none text-slate-300 leading-relaxed prose-headings:text-indigo-400 prose-a:text-indigo-400 prose-strong:text-white"
                  dangerouslySetInnerHTML={renderedSummary}
                />

                {currentResult.sources.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-slate-700">
                    <h3 className="text-xl font-semibold text-slate-300 mb-4">Cited Sources</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {currentResult.sources.map((source, index) => (
                        source.web && (
                          <div id={`source-${index}`} key={index} className="bg-slate-700/50 p-4 rounded-lg border border-slate-600 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center gap-3 mb-2">
                                <span className="flex-shrink-0 bg-indigo-800 text-indigo-200 rounded-full w-6 h-6 text-sm flex items-center justify-center font-bold">{index + 1}</span>
                                <h4 className="font-bold text-slate-200 truncate">{source.web.title}</h4>
                              </div>
                              <p className="text-xs text-slate-400 break-all">{source.web.uri}</p>
                            </div>
                            <a
                              href={source.web.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 text-center bg-slate-600 hover:bg-indigo-600 text-white font-semibold py-2 px-4 rounded-md text-sm transition"
                            >
                              Visit Source
                            </a>
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;