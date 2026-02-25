import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import UploadId from './pages/UploadId';
import OTP from './pages/OTP';
import Token from './pages/Token';
import CastVote from './pages/CastVote';
import Receipt from './pages/Receipt';
import MyVote from './pages/MyVote';
import News from './pages/News';
import Results from './pages/Results';
import Admin from './pages/Admin';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/news" element={<News />} />
              <Route path="/results" element={<Results />} />
              <Route path="/admin" element={<Admin />} />
              
              <Route path="/dashboard" element={
                <ProtectedRoute><Dashboard /></ProtectedRoute>
              } />
              <Route path="/upload-id" element={
                <ProtectedRoute><UploadId /></ProtectedRoute>
              } />
              <Route path="/otp" element={
                <ProtectedRoute><OTP /></ProtectedRoute>
              } />
              <Route path="/token" element={
                <ProtectedRoute><Token /></ProtectedRoute>
              } />
              <Route path="/vote" element={
                <ProtectedRoute><CastVote /></ProtectedRoute>
              } />
              <Route path="/receipt" element={
                <ProtectedRoute><Receipt /></ProtectedRoute>
              } />
              <Route path="/my-vote" element={
                <ProtectedRoute><MyVote /></ProtectedRoute>
              } />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
