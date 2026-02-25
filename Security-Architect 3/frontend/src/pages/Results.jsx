import { useState, useEffect } from 'react';
import { publicApi } from '../utils/api';

export default function Results() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchResults = async () => {
    try {
      const response = await publicApi.getResults();
      setResults(response.data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching results:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
    const interval = setInterval(fetchResults, 2000);
    return () => clearInterval(interval);
  }, []);

  const groupedResults = results.reduce((acc, result) => {
    if (!acc[result.ward]) {
      acc[result.ward] = [];
    }
    acc[result.ward].push(result);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-saffron"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-navy">Live Election Results</h1>
          <p className="text-gray-600 mt-2">
            Auto-refreshing every 2 seconds
          </p>
          <p className="text-sm text-gray-400 mt-1">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>

        {Object.keys(groupedResults).length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(groupedResults).map(([ward, candidates]) => {
              const totalVotes = candidates.reduce((sum, c) => sum + c.votes, 0);
              const leader = candidates[0];
              
              return (
                <div key={ward} className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-navy">{ward}</h2>
                    <span className="text-sm text-gray-500">{totalVotes} votes</span>
                  </div>
                  
                  <div className="space-y-3">
                    {candidates.map((candidate, index) => {
                      const percentage = totalVotes > 0 ? (candidate.votes / totalVotes) * 100 : 0;
                      const isLeading = index === 0 && candidate.votes > 0;
                      
                      return (
                        <div key={`${candidate.candidate_name}-${index}`}>
                          <div className="flex justify-between items-center mb-1">
                            <div className="flex items-center">
                              {isLeading && <span className="text-yellow-500 mr-1">👑</span>}
                              <span className={`text-sm ${isLeading ? 'font-bold text-navy' : 'text-gray-600'}`}>
                                {candidate.candidate_name}
                              </span>
                            </div>
                            <span className={`text-sm ${isLeading ? 'font-bold' : ''}`}>
                              {candidate.votes}
                            </span>
                          </div>
                          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isLeading ? 'bg-india-green' : 'bg-gray-400'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray-400 mt-1">{candidate.party}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card text-center max-w-lg mx-auto">
            <span className="text-5xl">🗳️</span>
            <h2 className="text-xl font-bold text-navy mt-4">No Votes Yet</h2>
            <p className="text-gray-600 mt-2">Results will appear here as votes are cast</p>
          </div>
        )}

        <div className="mt-12 text-center">
          <div className="inline-flex items-center space-x-2 text-sm text-gray-500">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            <span>Live updates enabled</span>
          </div>
        </div>
      </div>
    </div>
  );
}
