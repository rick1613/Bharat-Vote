import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function Dashboard() {
  const { user, refreshUser } = useAuth();

  if (!user) return null;

  const canUploadId = user.verification_status === 'NONE' || user.verification_status === 'REJECTED';
  const canRequestOtp = user.verification_status === 'APPROVED' && !user.voted && !user.token_issued;
  const canVote = user.verification_status === 'APPROVED' && !user.voted && user.token_issued;
  const needsAdminReview = user.verification_status === 'NEEDS_ADMIN_REVIEW';

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-navy">Voter Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome, {user.identifier}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="card">
            <h2 className="text-lg font-bold text-navy mb-4">Verification Status</h2>
            <StatusBadge status={user.verification_status} />
            {needsAdminReview && (
              <p className="mt-3 text-yellow-600 text-sm">
                Your ID is under admin review. Please wait for approval.
              </p>
            )}
            {user.ward && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-500">Assigned Ward</p>
                <p className="font-bold text-navy text-lg">{user.ward}</p>
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="text-lg font-bold text-navy mb-4">Voting Status</h2>
            {user.voted ? (
              <div>
                <span className="status-approved">Vote Cast</span>
                <p className="mt-3 text-gray-600">
                  <Link to="/my-vote" className="text-saffron hover:text-saffron-dark">
                    View Vote Details
                  </Link>
                </p>
              </div>
            ) : user.token_issued ? (
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                Token Issued - Ready to Vote
              </span>
            ) : (
              <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm font-semibold">
                Not Voted Yet
              </span>
            )}
          </div>
        </div>

        {user.extracted_fields && (
          <div className="card mb-8">
            <h2 className="text-lg font-bold text-navy mb-4">Extracted Voter Details</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {user.extracted_fields.epic_masked && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">EPIC</p>
                  <p className="font-mono text-sm font-bold text-navy">{user.extracted_fields.epic_masked}</p>
                </div>
              )}
              {user.extracted_fields.name && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Name</p>
                  <p className="text-sm font-bold text-navy">{user.extracted_fields.name}</p>
                </div>
              )}
              {user.extracted_fields.assembly_constituency && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Constituency</p>
                  <p className="text-sm font-bold text-navy">{user.extracted_fields.assembly_constituency}</p>
                </div>
              )}
              {user.extracted_fields.part_number && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Part No.</p>
                  <p className="text-sm font-bold text-navy">{user.extracted_fields.part_number}</p>
                </div>
              )}
            </div>
            {user.ocr_confidence !== null && user.ocr_confidence !== undefined && (
              <div className="mt-4 flex items-center">
                <span className="text-sm text-gray-500 mr-2">OCR Confidence:</span>
                <div className="flex-1 max-w-xs bg-gray-200 rounded-full h-2 mr-2">
                  <div 
                    className="bg-india-green h-2 rounded-full" 
                    style={{ width: `${(user.ocr_confidence || 0) * 100}%` }}
                  ></div>
                </div>
                <span className="text-sm font-bold text-navy">{Math.round((user.ocr_confidence || 0) * 100)}%</span>
              </div>
            )}
          </div>
        )}

        <div className="card">
          <h2 className="text-xl font-bold text-navy mb-6">Voting Steps</h2>
          
          <div className="space-y-6">
            <div className={`flex items-start p-4 rounded-lg ${user.verification_status !== 'NONE' ? 'bg-green-50' : 'bg-gray-50'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${user.verification_status !== 'NONE' ? 'bg-india-green text-white' : 'bg-gray-300 text-gray-600'}`}>
                1
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-navy">Upload Voter ID</h3>
                <p className="text-gray-600 text-sm mb-3">Upload your EPIC card for AI-powered verification and automatic ward assignment</p>
                {canUploadId && (
                  <Link to="/upload-id" className="btn-primary text-sm py-2 px-4 inline-block">
                    Upload ID
                  </Link>
                )}
                {user.verification_status === 'PENDING' && (
                  <p className="text-yellow-600 text-sm">Waiting for admin verification...</p>
                )}
                {needsAdminReview && (
                  <p className="text-yellow-600 text-sm">Under admin review - ward assignment pending...</p>
                )}
                {user.verification_status === 'APPROVED' && (
                  <p className="text-green-600 text-sm">ID verified and ward assigned successfully</p>
                )}
              </div>
            </div>

            <div className={`flex items-start p-4 rounded-lg ${user.token_issued ? 'bg-green-50' : user.verification_status === 'APPROVED' ? 'bg-gray-50' : 'bg-gray-100 opacity-60'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${user.token_issued ? 'bg-india-green text-white' : 'bg-gray-300 text-gray-600'}`}>
                2
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-navy">Request OTP & Get Token</h3>
                <p className="text-gray-600 text-sm mb-3">Verify your identity with OTP and receive your voting token</p>
                {canRequestOtp && (
                  <Link to="/otp" className="btn-primary text-sm py-2 px-4 inline-block">
                    Request OTP
                  </Link>
                )}
                {user.token_issued && !user.voted && (
                  <p className="text-blue-600 text-sm">Token issued - proceed to vote</p>
                )}
              </div>
            </div>

            <div className={`flex items-start p-4 rounded-lg ${user.voted ? 'bg-green-50' : canVote ? 'bg-gray-50' : 'bg-gray-100 opacity-60'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${user.voted ? 'bg-india-green text-white' : 'bg-gray-300 text-gray-600'}`}>
                3
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-navy">Cast Your Vote</h3>
                <p className="text-gray-600 text-sm mb-3">Select your candidate from your ward and submit your vote</p>
                {canVote && (
                  <Link to="/vote" className="btn-secondary text-sm py-2 px-4 inline-block">
                    Cast Vote Now
                  </Link>
                )}
                {user.voted && (
                  <p className="text-green-600 text-sm">Vote cast successfully</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="card mt-8 bg-navy text-white">
          <h2 className="text-xl font-bold mb-6 flex items-center">
            <span className="mr-2">🛡️</span> Security Features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="bg-saffron/20 p-2 rounded mr-3">
                  <span className="text-xl">🔄</span>
                </div>
                <div>
                  <h4 className="font-bold text-saffron">Double Voting Prevention</h4>
                  <p className="text-gray-300 text-sm">One-time cryptographic voting tokens ensure each voter can only submit a single ballot.</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="bg-saffron/20 p-2 rounded mr-3">
                  <span className="text-xl">🔐</span>
                </div>
                <div>
                  <h4 className="font-bold text-saffron">EPIC Hash Storage</h4>
                  <p className="text-gray-300 text-sm">Your Voter ID number is stored only as a secure hash, never in plain text.</p>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="bg-saffron/20 p-2 rounded mr-3">
                  <span className="text-xl">🤖</span>
                </div>
                <div>
                  <h4 className="font-bold text-saffron">AI Verification</h4>
                  <p className="text-gray-300 text-sm">Voter ID cards are verified using advanced AI to detect fraud and extract details automatically.</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="bg-saffron/20 p-2 rounded mr-3">
                  <span className="text-xl">📍</span>
                </div>
                <div>
                  <h4 className="font-bold text-saffron">Auto Ward Assignment</h4>
                  <p className="text-gray-300 text-sm">Your ward is automatically determined from your voter ID's constituency and polling part.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <button onClick={refreshUser} className="text-saffron hover:text-saffron-dark text-sm">
            Refresh Status
          </button>
        </div>
      </div>
    </div>
  );
}
