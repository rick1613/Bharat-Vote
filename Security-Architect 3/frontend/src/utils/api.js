import axios from 'axios';

const API_BASE_URL = '';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (identifier) => api.post('/auth/login', { identifier }),
};

export const voterApi = {
  getMe: () => api.get('/voter/me'),
  getMyVote: () => api.get('/voter/my-vote'),
  uploadId: (frontFile, backFile = null) => {
    const formData = new FormData();
    formData.append('front_file', frontFile);
    if (backFile) {
      formData.append('back_file', backFile);
    }
    return api.post('/voter/upload-id', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  requestOtp: () => api.post('/voter/request-otp'),
  verifyOtp: (otp) => api.post('/voter/verify-otp', { otp }),
  issueToken: () => api.post('/voter/issue-token'),
  getCandidates: () => api.get('/voter/candidates'),
  getWardCandidates: () => api.get('/voter/ward-candidates'),
  castVote: (token, candidateId, wardCandidateId = null) => {
    const payload = { token };
    if (wardCandidateId) {
      payload.ward_candidate_id = wardCandidateId;
    } else {
      payload.candidate_id = candidateId;
    }
    return api.post('/voter/cast-vote', payload);
  },
};

export const publicApi = {
  getNews: () => api.get('/api/news'),
  getResults: () => api.get('/api/results'),
};

export const adminApi = {
  getVoters: (adminKey) => api.get('/admin/voters', { headers: { 'X-Admin-Key': adminKey } }),
  verifyVoter: (adminKey, voterId, action, ward) => 
    api.post('/admin/verify-voter', { voter_id: voterId, action, ward }, { headers: { 'X-Admin-Key': adminKey } }),
  getResults: (adminKey) => api.get('/admin/results', { headers: { 'X-Admin-Key': adminKey } }),
  createNews: (adminKey, title, content) => 
    api.post('/admin/news', { title, content }, { headers: { 'X-Admin-Key': adminKey } }),
};

export default api;
