import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { voterApi } from '../utils/api';
import StatusBadge from '../components/StatusBadge';

export default function MyVote() {
  const [voteDetails, setVoteDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchVoteDetails = async () => {
      try {
        const response = await voterApi.getMyVote();
        setVoteDetails(response.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load vote details');
      } finally {
        setLoading(false);
      }
    };
    fetchVoteDetails();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-saffron"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-lg mx-auto px-4">
          <div className="card text-center">
            <span className="text-5xl">❌</span>
            <h1 className="text-2xl font-bold text-navy mt-4">Error</h1>
            <p className="text-gray-600 mt-2">{error}</p>
            <Link to="/dashboard" className="btn-primary mt-6 inline-block">
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-lg mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-navy">My Vote Details</h1>
        </div>

        <div className="card">
          <div className="space-y-6">
            <div className="flex justify-between items-center pb-4 border-b">
              <span className="text-gray-600">Verification Status</span>
              <StatusBadge status={voteDetails.verification_status} />
            </div>

            <div className="flex justify-between items-center pb-4 border-b">
              <span className="text-gray-600">Ward</span>
              <span className="font-bold text-navy">{voteDetails.ward || 'Not Assigned'}</span>
            </div>

            <div className="flex justify-between items-center pb-4 border-b">
              <span className="text-gray-600">Voted</span>
              <span className={`font-bold ${voteDetails.voted ? 'text-india-green' : 'text-gray-400'}`}>
                {voteDetails.voted ? 'Yes' : 'No'}
              </span>
            </div>

            {voteDetails.voted_at && (
              <div className="flex justify-between items-center pb-4 border-b">
                <span className="text-gray-600">Voted At</span>
                <span className="font-bold text-navy">
                  {new Date(voteDetails.voted_at).toLocaleString()}
                </span>
              </div>
            )}

            {voteDetails.receipt_hash && (
              <div className="pb-4">
                <span className="text-gray-600 block mb-2">Receipt Hash</span>
                <p className="font-mono text-sm bg-gray-50 p-3 rounded border break-all">
                  {voteDetails.receipt_hash}
                </p>
              </div>
            )}
          </div>

          <div className="bg-blue-50 p-4 rounded-lg mt-6">
            <p className="text-sm text-blue-700">
              For your privacy, your vote choice is never stored with your identity and cannot be displayed here.
            </p>
          </div>

          <div className="flex flex-col space-y-3 mt-6">
            <Link to="/results" className="btn-primary text-center">
              View Live Results
            </Link>
            <Link to="/dashboard" className="btn-outline text-center">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
