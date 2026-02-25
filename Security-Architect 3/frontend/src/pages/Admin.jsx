import { useState, useEffect } from 'react';
import { adminApi } from '../utils/api';
import StatusBadge from '../components/StatusBadge';

export default function Admin() {
  const [adminKey, setAdminKey] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('voters');
  const [voters, setVoters] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [newsTitle, setNewsTitle] = useState('');
  const [newsContent, setNewsContent] = useState('');

  const [selectedVoter, setSelectedVoter] = useState(null);
  const [verifyAction, setVerifyAction] = useState('');
  const [assignWard, setAssignWard] = useState('');

  const wards = [
    'Ward-128', 'Ward-129', 'Ward-130', 'Ward-131', 'Ward-132',
    'Ward-133', 'Ward-134', 'Ward-135', 'Ward-136',
    'Ward-1', 'Ward-2', 'Ward-3', 'Ward-4', 'Ward-5'
  ];

  const fetchVoters = async () => {
    try {
      const response = await adminApi.getVoters(adminKey);
      setVoters(response.data);
    } catch (err) {
      setError('Failed to fetch voters');
    }
  };

  const fetchResults = async () => {
    try {
      const response = await adminApi.getResults(adminKey);
      setResults(response.data);
    } catch (err) {
      setError('Failed to fetch results');
    }
  };

  useEffect(() => {
    if (authenticated) {
      fetchVoters();
      fetchResults();
      const interval = setInterval(() => {
        fetchResults();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [authenticated]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.getVoters(adminKey);
      setAuthenticated(true);
    } catch (err) {
      setError('Invalid admin key');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyVoter = async () => {
    if (!selectedVoter || !verifyAction) return;
    if (verifyAction === 'approve' && !assignWard) {
      setError('Please select a ward');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await adminApi.verifyVoter(adminKey, selectedVoter.id, verifyAction, assignWard);
      setSuccess(`Voter ${verifyAction}d successfully`);
      setSelectedVoter(null);
      setVerifyAction('');
      setAssignWard('');
      fetchVoters();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to verify voter');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNews = async (e) => {
    e.preventDefault();
    if (!newsTitle || !newsContent) return;

    setLoading(true);
    setError('');
    try {
      await adminApi.createNews(adminKey, newsTitle, newsContent);
      setSuccess('News created successfully');
      setNewsTitle('');
      setNewsContent('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create news');
    } finally {
      setLoading(false);
    }
  };

  const pendingReviewVoters = voters.filter(v => 
    v.verification_status === 'PENDING' || v.verification_status === 'NEEDS_ADMIN_REVIEW'
  );

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <span className="text-5xl">🔐</span>
            <h1 className="text-3xl font-bold text-navy mt-4">Admin Access</h1>
          </div>

          <div className="card">
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Key
                </label>
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  className="input-field"
                  placeholder="Enter admin key"
                  required
                />
              </div>

              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Authenticating...' : 'Login'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-navy">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              {pendingReviewVoters.length > 0 && (
                <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                  {pendingReviewVoters.length} pending review
                </span>
              )}
            </span>
            <button
              onClick={() => { setAuthenticated(false); setAdminKey(''); }}
              className="text-red-600 hover:text-red-700"
            >
              Logout
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
            {error}
            <button onClick={() => setError('')} className="float-right">×</button>
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-600 p-4 rounded-lg mb-6">
            {success}
            <button onClick={() => setSuccess('')} className="float-right">×</button>
          </div>
        )}

        <div className="flex space-x-4 mb-6">
          {['voters', 'news', 'results'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-saffron text-white'
                  : 'bg-white text-navy hover:bg-gray-100'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {activeTab === 'voters' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-navy">Voters</h2>
                  <button onClick={fetchVoters} className="text-saffron text-sm">Refresh</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">ID</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Identifier</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Ward</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">OCR</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Voted</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {voters.map((voter) => (
                        <tr key={voter.id} className={`hover:bg-gray-50 ${
                          (voter.verification_status === 'PENDING' || voter.verification_status === 'NEEDS_ADMIN_REVIEW') 
                            ? 'bg-yellow-50' : ''
                        }`}>
                          <td className="px-4 py-3 text-sm">{voter.id}</td>
                          <td className="px-4 py-3 text-sm">{voter.identifier}</td>
                          <td className="px-4 py-3"><StatusBadge status={voter.verification_status} /></td>
                          <td className="px-4 py-3 text-sm">{voter.ward || '-'}</td>
                          <td className="px-4 py-3 text-sm">
                            {voter.ocr_confidence !== null && voter.ocr_confidence !== undefined ? (
                              <span className={`px-2 py-1 rounded text-xs ${
                                voter.ocr_confidence >= 0.7 ? 'bg-green-100 text-green-800' :
                                voter.ocr_confidence >= 0.4 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {Math.round(voter.ocr_confidence * 100)}%
                              </span>
                            ) : '-'}
                          </td>
                          <td className="px-4 py-3 text-sm">{voter.voted ? '✅' : '❌'}</td>
                          <td className="px-4 py-3">
                            {(voter.verification_status === 'PENDING' || voter.verification_status === 'NEEDS_ADMIN_REVIEW') && (
                              <button
                                onClick={() => setSelectedVoter(voter)}
                                className="text-saffron hover:text-saffron-dark text-sm font-medium"
                              >
                                Review
                              </button>
                            )}
                            {voter.extracted_fields && (
                              <button
                                onClick={() => setSelectedVoter(voter)}
                                className="text-blue-600 hover:text-blue-700 text-sm font-medium ml-2"
                              >
                                View OCR
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div>
              {selectedVoter ? (
                <div className="card">
                  <h2 className="text-xl font-bold text-navy mb-4">
                    {selectedVoter.verification_status === 'PENDING' || selectedVoter.verification_status === 'NEEDS_ADMIN_REVIEW' 
                      ? 'Review Voter' : 'Voter Details'}
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-500">Identifier</p>
                      <p className="font-medium">{selectedVoter.identifier}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">ID Document</p>
                      <p className="text-sm">{selectedVoter.id_document_path || 'Not uploaded'}</p>
                    </div>

                    {selectedVoter.extracted_fields && (
                      <div className="bg-blue-50 p-3 rounded-lg">
                        <h3 className="font-bold text-blue-800 text-sm mb-2">OCR Extracted Data</h3>
                        <div className="space-y-2 text-sm">
                          {selectedVoter.extracted_fields.epic_masked && (
                            <div><span className="text-gray-500">EPIC:</span> <span className="font-mono">{selectedVoter.extracted_fields.epic_masked}</span></div>
                          )}
                          {selectedVoter.extracted_fields.name && (
                            <div><span className="text-gray-500">Name:</span> {selectedVoter.extracted_fields.name}</div>
                          )}
                          {selectedVoter.extracted_fields.father_or_husband_name && (
                            <div><span className="text-gray-500">F/H Name:</span> {selectedVoter.extracted_fields.father_or_husband_name}</div>
                          )}
                          {selectedVoter.extracted_fields.gender && (
                            <div><span className="text-gray-500">Gender:</span> {selectedVoter.extracted_fields.gender}</div>
                          )}
                          {selectedVoter.extracted_fields.assembly_constituency && (
                            <div><span className="text-gray-500">Constituency:</span> {selectedVoter.extracted_fields.assembly_constituency}</div>
                          )}
                          {selectedVoter.extracted_fields.part_number && (
                            <div><span className="text-gray-500">Part No:</span> {selectedVoter.extracted_fields.part_number}</div>
                          )}
                          {selectedVoter.extracted_fields.address && (
                            <div><span className="text-gray-500">Address:</span> {selectedVoter.extracted_fields.address}</div>
                          )}
                        </div>
                        {selectedVoter.ocr_confidence !== null && selectedVoter.ocr_confidence !== undefined && (
                          <div className="mt-2 pt-2 border-t border-blue-200">
                            <span className="text-gray-500 text-xs">Confidence:</span>
                            <div className="flex items-center mt-1">
                              <div className="flex-1 bg-blue-200 rounded-full h-2 mr-2">
                                <div 
                                  className="bg-blue-600 h-2 rounded-full" 
                                  style={{ width: `${(selectedVoter.ocr_confidence || 0) * 100}%` }}
                                ></div>
                              </div>
                              <span className="text-xs font-bold">{Math.round((selectedVoter.ocr_confidence || 0) * 100)}%</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {(selectedVoter.verification_status === 'PENDING' || selectedVoter.verification_status === 'NEEDS_ADMIN_REVIEW') && (
                      <>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => setVerifyAction('approve')}
                            className={`flex-1 py-2 rounded-lg font-medium ${
                              verifyAction === 'approve'
                                ? 'bg-india-green text-white'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => setVerifyAction('reject')}
                            className={`flex-1 py-2 rounded-lg font-medium ${
                              verifyAction === 'reject'
                                ? 'bg-red-500 text-white'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            Reject
                          </button>
                        </div>

                        {verifyAction === 'approve' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Assign Ward
                            </label>
                            <select
                              value={assignWard}
                              onChange={(e) => setAssignWard(e.target.value)}
                              className="input-field"
                            >
                              <option value="">Select Ward</option>
                              {wards.map((ward) => (
                                <option key={ward} value={ward}>{ward}</option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="flex space-x-2">
                          <button
                            onClick={() => { setSelectedVoter(null); setVerifyAction(''); setAssignWard(''); }}
                            className="btn-outline flex-1"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleVerifyVoter}
                            disabled={loading || !verifyAction}
                            className="btn-primary flex-1"
                          >
                            {loading ? 'Processing...' : 'Submit'}
                          </button>
                        </div>
                      </>
                    )}

                    {selectedVoter.verification_status !== 'PENDING' && selectedVoter.verification_status !== 'NEEDS_ADMIN_REVIEW' && (
                      <button
                        onClick={() => setSelectedVoter(null)}
                        className="btn-outline w-full"
                      >
                        Close
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="card text-center">
                  <span className="text-4xl">👆</span>
                  <p className="text-gray-600 mt-2">Select a voter to review</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'news' && (
          <div className="card max-w-2xl">
            <h2 className="text-xl font-bold text-navy mb-4">Create News</h2>
            <form onSubmit={handleCreateNews} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={newsTitle}
                  onChange={(e) => setNewsTitle(e.target.value)}
                  className="input-field"
                  placeholder="News title"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Content</label>
                <textarea
                  value={newsContent}
                  onChange={(e) => setNewsContent(e.target.value)}
                  className="input-field h-32"
                  placeholder="News content"
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Publishing...' : 'Publish News'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'results' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-navy">Live Results</h2>
              <button onClick={fetchResults} className="text-saffron text-sm">Refresh</button>
            </div>
            {results.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Ward</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Candidate</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Party</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">Votes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {results.map((r, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium">{r.ward}</td>
                        <td className="px-4 py-3 text-sm">{r.candidate_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{r.party}</td>
                        <td className="px-4 py-3 text-sm text-right font-bold">{r.votes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No votes cast yet</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
