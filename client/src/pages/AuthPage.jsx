import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const destination = location.state?.from?.pathname || '/dashboard';

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const credentials = {
      email: formData.get('email').trim(),
      password: formData.get('password')
    };

    try {
      if (isRegister) {
        await register({
          ...credentials,
          name: formData.get('name').trim()
        });
      } else {
        await login(credentials);
      }
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to continue. Try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-aside">
        <Link className="brand auth-brand" to="/">
          <span className="brand-mark">p</span>
          <span>pennywise<span className="brand-period">.</span></span>
        </Link>
        <div className="auth-pitch">
          <span className="auth-kicker">MONEY, MINDFULLY.</span>
          <h1>Make room for what matters.</h1>
          <p>
            A clearer view of your spending makes it easier to feel good about
            every next step.
          </p>
        </div>
        <div className="auth-aside-foot">
          <span>PLAN WITH PURPOSE</span>
          <span>SPEND WITH CONFIDENCE</span>
        </div>
        <div className="decor-orbit orbit-one" />
        <div className="decor-orbit orbit-two" />
      </section>
      <section className="auth-main">
        <div className="auth-mobile-brand">
          <Link className="brand" to="/">
            <span className="brand-mark">p</span>
            <span>pennywise<span className="brand-period">.</span></span>
          </Link>
        </div>
        <div className="auth-card">
          <p className="eyebrow">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</p>
          <h2>{isRegister ? 'Create your account' : 'Sign in to your account'}</h2>
          <p className="auth-subtitle">
            {isRegister
              ? 'A little more clarity starts right here.'
              : 'Your money overview is just a moment away.'}
          </p>

          {error && <div className="error-banner auth-error" role="alert">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="field">
                <span>Your name</span>
                <input
                  autoComplete="name"
                  maxLength="80"
                  name="name"
                  placeholder="Alex Morgan"
                  required
                />
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <input
                autoComplete="email"
                name="email"
                placeholder="you@example.com"
                required
                type="email"
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                maxLength="72"
                minLength={isRegister ? 8 : undefined}
                name="password"
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                required
                type="password"
              />
            </label>
            <button className="button button-primary auth-submit" disabled={submitting}>
              {submitting
                ? 'Please wait…'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
              {!submitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to Pennywise?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <p className="auth-privacy">Your financial data stays yours.</p>
        </div>
      </section>
    </main>
  );
}

export default AuthPage;
