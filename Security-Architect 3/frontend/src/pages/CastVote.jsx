import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { voterApi } from '../utils/api';

export default function CastVote() {
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingCandidates, setFetchingCandidates] = useState(true);
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [isWardSystem, setIsWardSystem] = useState(false);

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        if (user?.ward_id) {
          const response = await voterApi.getWardCandidates();
          setCandidates(response.data);
          setIsWardSystem(true);
        } else {
          const response = await voterApi.getCandidates();
          setCandidates(response.data);
          setIsWardSystem(false);
        }
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load candidates');
      } finally {
        setFetchingCandidates(false);
      }
    };

    if (user?.verification_status === 'APPROVED' && user?.token_issued && !user?.voted) {
      fetchCandidates();
    } else {
      setFetchingCandidates(false);
    }
  }, [user]);

  if (user?.voted) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-lg mx-auto px-4">
          <div className="card text-center">
            <span className="text-5xl">✅</span>
            <h1 className="text-2xl font-bold text-navy mt-4">Already Voted</h1>
            <p className="text-gray-600 mt-2">You have already cast your vote.</p>
            <button onClick={() => navigate('/my-vote')} className="btn-primary mt-6">
              View Vote Details
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user?.token_issued) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-lg mx-auto px-4">
          <div className="card text-center">
            <span className="text-5xl">⚠️</span>
            <h1 className="text-2xl font-bold text-navy mt-4">Token Required</h1>
            <p className="text-gray-600 mt-2">You need to obtain a voting token first.</p>
            <button onClick={() => navigate('/otp')} className="btn-primary mt-6">
              Get Token
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCandidate || !token) {
      setError('Please select a candidate and enter your token');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let response;
      if (isWardSystem) {
        response = await voterApi.castVote(token, null, selectedCandidate);
      } else {
        response = await voterApi.castVote(token, selectedCandidate, null);
      }
      await refreshUser();
      navigate('/receipt', { state: { receipt: response.data } });
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to cast vote');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingCandidates) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-saffron"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-2xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-navy">Cast Your Vote</h1>
          <p className="text-gray-600 mt-2">Ward: {user?.ward}</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="card mb-6">
            <h2 className="text-xl font-bold text-navy mb-4">Select Candidate</h2>
            <div className="space-y-3">
              {candidates.length > 0 ? (
                candidates.map((candidate) => {
                  const candidateId = isWardSystem ? candidate.id : candidate.id;
                  const candidateName = isWardSystem ? candidate.politician_name : candidate.name;
                  return (
                    <div
                      key={candidateId}
                      onClick={() => setSelectedCandidate(candidateId)}
                      className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedCandidate === candidateId
                          ? 'border-india-green bg-green-50'
                          : 'border-gray-200 hover:border-saffron'
                      }`}
                    >
                      <input
                        type="radio"
                        name="candidate"
                        id={`candidate-${candidateId}`}
                        value={candidateId}
                        checked={selectedCandidate === candidateId}
                        onChange={() => setSelectedCandidate(candidateId)}
                        className="w-5 h-5 accent-india-green mr-4"
                      />
                      <div className="w-12 h-12 bg-saffron/20 rounded-full flex items-center justify-center mr-4">
                        <span className="text-2xl">🏛️</span>
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-navy">{candidateName}</p>
                        <p className="text-gray-600 text-sm">{candidate.party}</p>
                      </div>
                      {candidate.symbol && (
                        <span className="text-gray-400 text-sm">{candidate.symbol}</span>
                      )}
                      {selectedCandidate === candidateId && (
                        <span className="text-india-green text-2xl ml-4 font-bold">SELECTED</span>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                  <p className="text-gray-500 font-medium">No candidates found for {user?.ward || 'your ward'}.</p>
                  <p className="text-sm text-gray-400 mt-1">Please contact admin if this is unexpected.</p>
                </div>
              )}
            </div>
          </div>

          <div className="card mb-6">
            <h2 className="text-xl font-bold text-navy mb-4">Enter Your Voting Token</h2>
            <input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="input-field font-mono"
              placeholder="Paste your voting token here"
              required
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
              {error}
            </div>
          )}

          <div className="bg-yellow-50 p-4 rounded-lg mb-6">
            <h3 className="font-bold text-yellow-800 mb-2">Confirm Your Vote</h3>
            <p className="text-sm text-yellow-700">
              Once submitted, your vote cannot be changed. Please review your selection carefully.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || !selectedCandidate || !token}
            className="btn-secondary w-full text-lg"
          >
            {loading ? 'Submitting Vote...' : 'Submit Vote'}
          </button>
        </form>
      </div>
    </div>
  );
}
