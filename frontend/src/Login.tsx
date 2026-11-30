import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './auth/useAuth';
import PawMark from './components/PawMark';

interface DemoAccount {
  role: string;
  email: string;
  password: string;
}

const demoAccounts: DemoAccount[] = [
  { role: 'Admin', email: 'admin@umbc.edu', password: 'password123' },
  { role: 'Staff', email: 'staff@umbc.edu', password: 'password123' },
  { role: 'Leader', email: 'leader@umbc.edu', password: 'password123' },
];

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError('');
    setIsSubmitting(true);

    try {
      const result = await login(email.trim(), password);
      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.errorMsg || 'Email or password is incorrect.');
      }
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-welcome" aria-labelledby="welcome-title">
        <div className="login-brand">
          <span className="login-brand-mark">
            <PawMark />
          </span>
          <span className="login-brand-name">
            RETRIEVER <strong>CARE</strong>
            <small>UMBC · BASIC NEEDS</small>
          </span>
        </div>

        <div className="login-welcome-copy">
          <span className="eyebrow">MAKING EVERY REQUEST COUNT</span>
          <h1 id="welcome-title">
            Welcome
            <br />
            back<span className="welcome-period">.</span>
          </h1>
          <p>
            Understand the impact.
            <br />
            Plan for what&apos;s next.
          </p>
          <div className="welcome-accent">
            <PawMark />
            <span>Care for our community.</span>
          </div>
        </div>

        <span className="login-welcome-footer">
          RETRIEVER CARE · INSIGHTS &amp; FORECASTING
        </span>
      </section>

      <section className="login-form-panel" aria-labelledby="login-title">
        <div className="login-form-inner">
          <div className="login-form-emblem">
            <PawMark />
          </div>
          <p className="eyebrow eyebrow-gold">STAFF PORTAL</p>
          <h2 id="login-title">Sign in to CARE.</h2>
          <p className="login-form-intro">
            A clear view of student support, service insights, and resource planning.
          </p>

          <form className="login-form" onSubmit={handleLogin}>
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              placeholder="name@umbc.edu"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError('');
              }}
              disabled={isSubmitting}
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError('');
              }}
              disabled={isSubmitting}
              required
            />

            {error && (
              <p
                className="login-error"
                role="alert"
                style={{ color: '#ef4444', fontWeight: 600, margin: '8px 0' }}
              >
                {error}
              </p>
            )}

            <button
              className="login-submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Enter dashboard'}{' '}
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          {import.meta.env.DEV && (
            <details className="demo-accounts">
              <summary>Use a demo account</summary>
              <div className="demo-account-options">
                {demoAccounts.map((account) => (
                  <button
                    key={account.role}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setEmail(account.email);
                      setPassword(account.password);
                      setError('');
                    }}
                  >
                    <strong>{account.role}</strong>
                    <span>{account.email}</span>
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>
      </section>
    </main>
  );
};

export default Login;
