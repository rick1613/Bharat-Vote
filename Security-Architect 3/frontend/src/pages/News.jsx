import { useState, useEffect } from 'react';
import { publicApi } from '../utils/api';

export default function News() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await publicApi.getNews();
        setNews(response.data);
      } catch (error) {
        console.error('Error fetching news:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchNews();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-saffron"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-navy">Latest News</h1>
          <p className="text-gray-600 mt-2">Stay updated with election announcements</p>
        </div>

        {news.length > 0 ? (
          <div className="space-y-6">
            {news.map((item) => (
              <article key={item.id} className="card">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-navy mb-2">{item.title}</h2>
                    <p className="text-gray-600 whitespace-pre-line">{item.content}</p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t">
                  <span className="text-sm text-gray-400">
                    {new Date(item.created_at).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="card text-center">
            <span className="text-5xl">📰</span>
            <h2 className="text-xl font-bold text-navy mt-4">No News Yet</h2>
            <p className="text-gray-600 mt-2">Check back later for updates</p>
          </div>
        )}
      </div>
    </div>
  );
}
