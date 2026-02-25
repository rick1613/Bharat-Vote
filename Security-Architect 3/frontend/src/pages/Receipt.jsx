import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useEffect } from 'react';

export default function Receipt() {
  const location = useLocation();
  const navigate = useNavigate();
  const receipt = location.state?.receipt;

  useEffect(() => {
    if (!receipt) {
      navigate('/dashboard');
    }
  }, [receipt, navigate]);

  if (!receipt) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-lg mx-auto px-4">
        <div className="card text-center">
          <div className="w-20 h-20 bg-india-green rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl text-white">✓</span>
          </div>
          
          <h1 className="text-3xl font-bold text-navy">Vote Cast Successfully!</h1>
          <p className="text-gray-600 mt-2">Your vote has been recorded anonymously</p>

          <div className="bg-gray-50 rounded-lg p-6 mt-8 text-left">
            <h2 className="font-bold text-navy mb-4 text-center">Vote Receipt</h2>
            
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Receipt Hash</p>
                <p className="font-mono text-sm bg-white p-2 rounded border break-all">
                  {receipt.receipt_hash}
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Ward</p>
                  <p className="font-bold text-navy">{receipt.ward}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Voted At</p>
                  <p className="font-bold text-navy">
                    {new Date(receipt.voted_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-green-50 p-4 rounded-lg mt-6">
            <p className="text-sm text-green-700">
              Your vote choice is NOT stored with your identity. This receipt proves you voted but does not reveal your choice.
            </p>
          </div>

          <div className="flex flex-col space-y-3 mt-8">
            <Link to="/my-vote" className="btn-primary">
              View My Vote Details
            </Link>
            <Link to="/results" className="btn-outline">
              View Live Results
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
