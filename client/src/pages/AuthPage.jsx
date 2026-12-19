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
  const [notice, setNotice] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const destination = location.state?.from?.pathname || '/dashboard';

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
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
          <div className="auth-card-panel">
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
                <span className="auth-input-wrap">
                  <svg aria-hidden="true" className="auth-input-icon" viewBox="0 0 24 24">
                    <rect height="14" rx="2" width="18" x="3" y="5" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                  <input
                    autoComplete="email"
                    name="email"
                    placeholder="email@pennywise.com"
                    required
                    type="email"
                  />
                </span>
              </label>
              <label className="field">
                <span className="auth-field-label-row">
                  <span>Password</span>
                  {!isRegister && (
                    <button
                      className="auth-forgot-button"
                      onClick={() => setNotice('Password reset is not available yet. Please contact your administrator.')}
                      type="button"
                    >
                      Forgot password?
                    </button>
                  )}
                </span>
                <span className="auth-input-wrap">
                  <svg aria-hidden="true" className="auth-input-icon auth-lock-icon" viewBox="0 0 24 24">
                    <rect height="11" rx="2" width="14" x="5" y="10" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
                  </svg>
                  <input
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    maxLength="72"
                    minLength={isRegister ? 8 : undefined}
                    name="password"
                    placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
                    required
                    type={passwordVisible ? 'text' : 'password'}
                  />
                  <button
                    aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                    aria-pressed={passwordVisible}
                    className="auth-password-toggle"
                    onClick={() => setPasswordVisible((visible) => !visible)}
                    type="button"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
                      <circle cx="12" cy="12" r="2.5" />
                      {passwordVisible && <path d="m4 4 16 16" />}
                    </svg>
                  </button>
                </span>
              </label>
              {notice && <p className="auth-notice" role="status">{notice}</p>}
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
          </div>
          <p className="auth-privacy">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            256-bit encrypted. Your financial data stays yours.
          </p>
        </div>
      </section>
    </main>
  );
}

export default AuthPage;
