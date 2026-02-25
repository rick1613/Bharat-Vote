import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { voterApi } from '../utils/api';

export default function UploadId() {
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [frontPreview, setFrontPreview] = useState(null);
  const [backPreview, setBackPreview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  if (user?.verification_status === 'APPROVED') {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-lg mx-auto px-4">
          <div className="card text-center">
            <span className="text-5xl">✅</span>
            <h1 className="text-2xl font-bold text-navy mt-4">Already Verified</h1>
            <p className="text-gray-600 mt-2">Your ID has been verified. You cannot re-upload.</p>
            <button onClick={() => navigate('/dashboard')} className="btn-primary mt-6">
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const validateFile = (file) => {
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      return 'Only PNG and JPEG files are allowed';
    }
    if (file.size > 5 * 1024 * 1024) {
      return 'File size must be less than 5MB';
    }
    return null;
  };

  const handleFrontChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const errorMsg = validateFile(selectedFile);
      if (errorMsg) {
        setError(errorMsg);
        return;
      }
      setFrontFile(selectedFile);
      setFrontPreview(URL.createObjectURL(selectedFile));
      setError('');
      setUploadResult(null);
    }
  };

  const handleBackChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const errorMsg = validateFile(selectedFile);
      if (errorMsg) {
        setError(errorMsg);
        return;
      }
      setBackFile(selectedFile);
      setBackPreview(URL.createObjectURL(selectedFile));
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!frontFile) {
      setError('Please upload the front of your Voter ID');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await voterApi.uploadId(frontFile, backFile);
      setUploadResult(response.data);
      await refreshUser();
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (uploadResult) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-2xl mx-auto px-4">
          <div className="text-center mb-8">
            <span className="text-5xl">✅</span>
            <h1 className="text-3xl font-bold text-navy mt-4">ID Verified Successfully</h1>
            <p className="text-gray-600 mt-2">{uploadResult.message}</p>
          </div>

          <div className="card mb-6">
            <h2 className="text-xl font-bold text-navy mb-4">Extracted Voter Details</h2>
            {uploadResult.extracted_details && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {uploadResult.extracted_details.epic_masked && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">EPIC Number</p>
                    <p className="font-mono font-bold text-navy">{uploadResult.extracted_details.epic_masked}</p>
                  </div>
                )}
                {uploadResult.extracted_details.name && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Name</p>
                    <p className="font-bold text-navy">{uploadResult.extracted_details.name}</p>
                  </div>
                )}
                {uploadResult.extracted_details.father_or_husband_name && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Father/Husband Name</p>
                    <p className="font-bold text-navy">{uploadResult.extracted_details.father_or_husband_name}</p>
                  </div>
                )}
                {uploadResult.extracted_details.gender && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Gender</p>
                    <p className="font-bold text-navy">{uploadResult.extracted_details.gender}</p>
                  </div>
                )}
                {(uploadResult.extracted_details.date_of_birth || uploadResult.extracted_details.age) && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Date of Birth / Age</p>
                    <p className="font-bold text-navy">
                      {uploadResult.extracted_details.date_of_birth || `Age: ${uploadResult.extracted_details.age}`}
                    </p>
                  </div>
                )}
                {uploadResult.extracted_details.assembly_constituency && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Assembly Constituency</p>
                    <p className="font-bold text-navy">{uploadResult.extracted_details.assembly_constituency}</p>
                  </div>
                )}
                {uploadResult.extracted_details.part_number && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">Polling Part Number</p>
                    <p className="font-bold text-navy">{uploadResult.extracted_details.part_number}</p>
                  </div>
                )}
                {uploadResult.extracted_details.address && (
                  <div className="bg-gray-50 p-3 rounded-lg md:col-span-2">
                    <p className="text-sm text-gray-500">Address</p>
                    <p className="font-bold text-navy">{uploadResult.extracted_details.address}</p>
                  </div>
                )}
                {uploadResult.extracted_details.confidence_score !== undefined && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">OCR Confidence</p>
                    <div className="flex items-center mt-1">
                      <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                        <div 
                          className="bg-india-green h-2 rounded-full" 
                          style={{ width: `${(uploadResult.extracted_details.confidence_score || 0) * 100}%` }}
                        ></div>
                      </div>
                      <span className="font-bold text-navy">{Math.round((uploadResult.extracted_details.confidence_score || 0) * 100)}%</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="card mb-6 bg-india-green/10 border-2 border-india-green">
            <h2 className="text-xl font-bold text-navy mb-4">Ward Assignment</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {uploadResult.constituency_name && (
                <div>
                  <p className="text-sm text-gray-500">Constituency</p>
                  <p className="font-bold text-navy text-lg">{uploadResult.constituency_name}</p>
                </div>
              )}
              {uploadResult.assigned_ward && (
                <div>
                  <p className="text-sm text-gray-500">Assigned Ward</p>
                  <p className="font-bold text-navy text-lg">{uploadResult.assigned_ward}</p>
                </div>
              )}
              {uploadResult.assigned_area && (
                <div className="md:col-span-2">
                  <p className="text-sm text-gray-500">Area</p>
                  <p className="font-bold text-navy text-lg">{uploadResult.assigned_area}</p>
                </div>
              )}
            </div>
          </div>

          {uploadResult.needs_admin_review && (
            <div className="bg-yellow-50 border-2 border-yellow-400 p-4 rounded-lg mb-6">
              <h3 className="font-bold text-yellow-800 mb-2">Pending Admin Review</h3>
              <p className="text-sm text-yellow-700">
                Your ward could not be automatically assigned. An administrator will review your submission.
              </p>
            </div>
          )}

          <button onClick={() => navigate('/dashboard')} className="btn-primary w-full">
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-2xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-navy">Upload Voter ID</h1>
          <p className="text-gray-600 mt-2">Upload both sides of your Voter ID (EPIC) card for AI-powered verification</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Front of Voter ID <span className="text-red-500">*</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-saffron transition-colors">
                  <input
                    type="file"
                    id="front-upload"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleFrontChange}
                    className="hidden"
                  />
                  <label htmlFor="front-upload" className="cursor-pointer">
                    {frontPreview ? (
                      <img src={frontPreview} alt="Front Preview" className="max-h-40 mx-auto rounded-lg" />
                    ) : (
                      <div>
                        <span className="text-3xl">📄</span>
                        <p className="mt-2 text-gray-600 text-sm">Click to upload front</p>
                        <p className="text-xs text-gray-400">PNG, JPG up to 5MB</p>
                      </div>
                    )}
                  </label>
                </div>
                {frontFile && (
                  <p className="text-xs text-gray-500 mt-2 truncate">{frontFile.name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Back of Voter ID <span className="text-gray-400">(Optional)</span>
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-saffron transition-colors">
                  <input
                    type="file"
                    id="back-upload"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleBackChange}
                    className="hidden"
                  />
                  <label htmlFor="back-upload" className="cursor-pointer">
                    {backPreview ? (
                      <img src={backPreview} alt="Back Preview" className="max-h-40 mx-auto rounded-lg" />
                    ) : (
                      <div>
                        <span className="text-3xl">📄</span>
                        <p className="mt-2 text-gray-600 text-sm">Click to upload back</p>
                        <p className="text-xs text-gray-400">PNG, JPG up to 5MB</p>
                      </div>
                    )}
                  </label>
                </div>
                {backFile && (
                  <p className="text-xs text-gray-500 mt-2 truncate">{backFile.name}</p>
                )}
              </div>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-bold text-blue-800 mb-2">AI-Powered Verification</h3>
              <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
                <li>Upload clear photos of both sides of your Voter ID (EPIC) card</li>
                <li>AI will extract your details automatically from both images</li>
                <li>Your ward will be assigned based on your constituency</li>
                <li>EPIC number is stored securely as hash only</li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={loading || !frontFile}
              className="btn-primary w-full"
            >
              {loading ? 'Verifying with AI...' : 'Upload & Verify'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
