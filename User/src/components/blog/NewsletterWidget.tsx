'use client';

import { useState } from 'react';
import { Mail } from 'lucide-react';

export default function NewsletterWidget() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ type: 'success', text: data.message || 'Successfully subscribed!' });
        setEmail('');
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to subscribe.' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Something went wrong. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F07B75] rounded-xl p-8 text-white text-center">
      <div className="w-12 h-12 rounded-full border border-white/30 flex items-center justify-center mx-auto mb-4">
        <Mail size={22} className="text-white" />
      </div>
      <h3 className="text-xl font-bold mb-3">Stay Updated!</h3>
      <p className="text-white/90 text-sm mb-6 leading-relaxed px-2">
        Subscribe to our newsletter and get the latest travel tips and exclusive offers straight to your inbox.
      </p>
      <form onSubmit={handleSubscribe} className="space-y-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          className="w-full px-4 py-3 rounded bg-white text-slate-800 placeholder:text-slate-400 outline-none text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#1F2937] hover:bg-slate-900 disabled:opacity-60 text-white font-bold py-3 rounded text-sm transition-colors cursor-pointer"
        >
          {loading ? 'Subscribing...' : 'Subscribe Now'}
        </button>
      </form>
      {message && (
        <p className={`mt-3 text-xs font-medium ${message.type === 'success' ? 'text-white' : 'text-yellow-100'}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
