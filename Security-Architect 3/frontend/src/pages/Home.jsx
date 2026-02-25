import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { publicApi } from '../utils/api';

export default function Home() {
  const [news, setNews] = useState([]);
  const [results, setResults] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [newsRes, resultsRes] = await Promise.all([
          publicApi.getNews(),
          publicApi.getResults()
        ]);
        setNews(newsRes.data.slice(0, 3));
        setResults(resultsRes.data.slice(0, 5));
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-br from-saffron via-white to-india-green py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl font-bold text-navy mb-6">
            Bharat Vote
          </h1>
          <p className="text-xl text-gray-700 mb-8 max-w-2xl mx-auto">
            A secure, transparent, and accessible electronic voting system for India.
            Your vote is your voice - make it count.
          </p>
          <div className="flex justify-center space-x-4">
            <Link to="/login" className="btn-primary text-lg">
              Login to Vote
            </Link>
            <Link to="/results" className="btn-outline text-lg">
              View Results
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-navy text-center mb-12">How Voting Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: 1, title: 'Register', desc: 'Login with your email or phone and upload your ID for verification' },
              { step: 2, title: 'Get Verified', desc: 'Wait for admin approval and ward assignment' },
              { step: 3, title: 'Request OTP & Token', desc: 'Once verified, request OTP and get your one-time voting token' },
              { step: 4, title: 'Cast Your Vote', desc: 'Select your candidate and submit your anonymous vote' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-16 h-16 bg-saffron text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold text-navy mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-navy">Latest News</h2>
                <Link to="/news" className="text-saffron hover:text-saffron-dark font-medium">
                  View All
                </Link>
              </div>
              {news.length > 0 ? (
                <div className="space-y-4">
                  {news.map((item) => (
                    <div key={item.id} className="card">
                      <h3 className="font-bold text-navy mb-2">{item.title}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2">{item.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No news available</p>
              )}
            </div>

            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-navy">Live Results Preview</h2>
                <Link to="/results" className="text-saffron hover:text-saffron-dark font-medium">
                  Full Results
                </Link>
              </div>
              {results.length > 0 ? (
                <div className="card">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 text-navy">Ward</th>
                        <th className="text-left py-2 text-navy">Leading</th>
                        <th className="text-right py-2 text-navy">Votes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r, i) => (
                        <tr key={i} className="border-b last:border-0">
                          <td className="py-2">{r.ward}</td>
                          <td className="py-2">{r.candidate_name}</td>
                          <td className="py-2 text-right font-bold">{r.votes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="card text-center text-gray-500">
                  No votes have been cast yet
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-navy text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Security Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: '🔐', title: 'End-to-End Security', desc: 'All data is encrypted and protected with industry-standard security protocols' },
              { icon: '🎭', title: 'Anonymous Voting', desc: 'Your vote is stored separately from your identity - complete privacy guaranteed' },
              { icon: '🎫', title: 'One-Time Tokens', desc: 'Unique voting tokens that can only be used once, preventing duplicate votes' },
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="text-5xl mb-4">{item.icon}</div>
                <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                <p className="text-gray-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
