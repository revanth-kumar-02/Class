import { useState } from 'react';
import { BookIcon } from '../components/Icons.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

export function LoginView({ initialError = '', onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialError);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setError('Missing SUPABASE_URL or SUPABASE_ANON_KEY configuration.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) throw signInErr;
      await onSignedIn();
    } catch (err) {
      setError(err.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark" aria-hidden="true">
          <BookIcon />
        </div>
        <h1 className="auth-title">Class Admin</h1>
        <p className="auth-sub">
          Sign in with your class admin account to manage semester, subjects,
          students, and expired assignments.
        </p>

        {!isSupabaseConfigured && (
          <div className="banner banner-error" role="alert">
            Supabase environment variables are missing. Set SUPABASE_URL and
            SUPABASE_ANON_KEY (or VITE_SUPABASE_*).
          </div>
        )}

        {(error || initialError) && (
          <div className="banner banner-error" role="alert">
            {error || initialError}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              className="input"
              type="email"
              autoComplete="email"
              required
              placeholder="admin@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              className="input"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            className="btn btn-primary"
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
