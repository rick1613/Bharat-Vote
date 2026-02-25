export default function Footer() {
  return (
    <footer className="bg-navy text-white py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <span className="text-2xl">🗳️</span>
              <span className="text-xl font-bold">Bharat Vote</span>
            </div>
            <p className="text-gray-300 text-sm">
              A secure, transparent, and accessible electronic voting system for India.
            </p>
          </div>
          
          <div>
            <h3 className="font-bold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li><a href="/news" className="hover:text-saffron transition-colors">Latest News</a></li>
              <li><a href="/results" className="hover:text-saffron transition-colors">View Results</a></li>
              <li><a href="/login" className="hover:text-saffron transition-colors">Voter Login</a></li>
              <li><a href="/admin" className="hover:text-saffron transition-colors">Admin Dashboard</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-bold mb-4">Security</h3>
            <ul className="space-y-2 text-gray-300 text-sm">
              <li>End-to-end encryption</li>
              <li>Anonymous vote storage</li>
              <li>One-time voting tokens</li>
              <li>Secure receipt system</li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-600 mt-8 pt-6 text-center text-gray-400 text-sm">
          <p>Bharat Vote - Secure Electronic Voting System</p>
          <p className="mt-1">Building trust in democracy through technology</p>
        </div>
      </div>
    </footer>
  );
}
