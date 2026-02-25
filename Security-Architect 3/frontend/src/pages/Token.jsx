import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

export default function Token() {
  const location = useLocation();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  
  const token = location.state?.token;
  const expiresIn = location.state?.expiresIn || 15;

  useEffect(() => {
    if (!token) {
      navigate('/dashboard');
    }
  }, [token, navigate]);

  if (!token) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-lg mx-auto px-4">
        <div className="card text-center">
          <span className="text-5xl">🎫</span>
          <h1 className="text-2xl font-bold text-navy mt-4">Your Voting Token</h1>
          
          <div className="bg-gray-100 p-4 rounded-lg mt-6">
            <p className="text-xs text-gray-500 mb-2">ONE-TIME VOTING TOKEN</p>
            <p className="font-mono text-lg break-all bg-white p-3 rounded border-2 border-saffron">
              {token}
            </p>
          </div>

          <button
            onClick={handleCopy}
            className="mt-4 text-saffron hover:text-saffron-dark font-medium"
          >
            {copied ? '✓ Copied!' : 'Copy Token'}
          </button>

          <div className="bg-red-50 p-4 rounded-lg mt-6">
            <h3 className="font-bold text-red-800 mb-2">Important!</h3>
            <ul className="text-sm text-red-700 text-left list-disc list-inside space-y-1">
              <li>This token is shown only ONCE</li>
              <li>Token expires in {expiresIn} minutes</li>
              <li>Save or copy this token before proceeding</li>
              <li>You cannot request another token</li>
            </ul>
          </div>

          <button
            onClick={() => navigate('/vote')}
            className="btn-secondary w-full mt-6"
          >
            Proceed to Vote
          </button>
        </div>
      </div>
    </div>
  );
}
