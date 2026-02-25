import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-md border-b-4 border-saffron">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <span className="text-2xl">🗳️</span>
              <span className="text-xl font-bold text-navy">Bharat Vote</span>
            </Link>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link to="/news" className="text-navy hover:text-saffron transition-colors font-medium">
              News
            </Link>
            <Link to="/results" className="text-navy hover:text-saffron transition-colors font-medium">
              Results
            </Link>
            
            {user ? (
              <>
                <Link to="/dashboard" className="text-navy hover:text-saffron transition-colors font-medium">
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-navy hover:text-red-600 transition-colors font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="btn-primary text-sm py-2 px-4">
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
