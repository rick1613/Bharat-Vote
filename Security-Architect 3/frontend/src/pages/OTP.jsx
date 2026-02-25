import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { voterApi } from '../utils/api';

export default function OTP() {
  const [step, setStep] = useState('request');
  const [otp, setOtp] = useState('');
  const [debugOtp, setDebugOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  if (user?.verification_status !== 'APPROVED') {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-lg mx-auto px-4">
          <div className="card text-center">
            <span className="text-5xl">⚠️</span>
            <h1 className="text-2xl font-bold text-navy mt-4">Verification Required</h1>
            <p className="text-gray-600 mt-2">Your ID must be verified before requesting OTP.</p>
            <button onClick={() => navigate('/dashboard')} className="btn-primary mt-6">
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user?.token_issued) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-lg mx-auto px-4">
          <div className="card text-center">
            <span className="text-5xl">✅</span>
            <h1 className="text-2xl font-bold text-navy mt-4">Token Already Issued</h1>
            <p className="text-gray-600 mt-2">Your voting token has been issued. Proceed to vote.</p>
            <button onClick={() => navigate('/vote')} className="btn-secondary mt-6">
              Cast Your Vote
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleRequestOtp = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await voterApi.requestOtp();
      if (response.data.otp) {
        setDebugOtp(response.data.otp);
      }
      setStep('verify');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await voterApi.verifyOtp(otp);
      setStep('token');
    } catch (err) {
      setError(err.response?.data?.detail || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleIssueToken = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await voterApi.issueToken();
      await refreshUser();
      navigate('/token', { state: { token: response.data.token, expiresIn: response.data.expires_in_minutes } });
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to issue token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-lg mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-navy">
            {step === 'request' && 'Request OTP'}
            {step === 'verify' && 'Verify OTP'}
            {step === 'token' && 'Get Voting Token'}
          </h1>
        </div>

        <div className="card">
          {step === 'request' && (
            <div className="text-center space-y-6">
              <span className="text-5xl">📱</span>
              <p className="text-gray-600">
                Click below to receive a One-Time Password for verification.
              </p>
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                  {error}
                </div>
              )}
              <button
                onClick={handleRequestOtp}
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? 'Sending OTP...' : 'Request OTP'}
              </button>
            </div>
          )}

          {step === 'verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="text-center">
                <span className="text-5xl">🔐</span>
                <p className="text-gray-600 mt-4">Enter the OTP sent to your registered contact</p>
              </div>

              {debugOtp && (
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-blue-600">Debug Mode - OTP:</p>
                  <p className="text-2xl font-bold text-blue-800">{debugOtp}</p>
                </div>
              )}

              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="input-field text-center text-2xl tracking-widest"
                placeholder="000000"
                maxLength={6}
                required
              />

              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="btn-primary w-full"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
            </form>
          )}

          {step === 'token' && (
            <div className="text-center space-y-6">
              <span className="text-5xl">✅</span>
              <h2 className="text-xl font-bold text-navy">OTP Verified!</h2>
              <p className="text-gray-600">
                Click below to receive your one-time voting token. This token can only be used once.
              </p>
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                  {error}
                </div>
              )}
              <button
                onClick={handleIssueToken}
                disabled={loading}
                className="btn-secondary w-full"
              >
                {loading ? 'Issuing Token...' : 'Get Voting Token'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
