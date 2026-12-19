import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const navigation = [
  { to: '/dashboard', label: 'Overview', icon: '◫' },
  { to: '/expenses', label: 'Transactions', icon: '↕' },
  { to: '/budgets', label: 'Budgets', icon: '◎' }
];

function AppLayout() {
  const { user, logout } = useAuth();
  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) logout();
  };
  const initials = user?.name
    ?.split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/dashboard">
          <span className="brand-mark">p</span>
          <span>pennywise<span className="brand-period">.</span></span>
        </NavLink>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              to={item.to}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="note-icon">✦</span>
            <strong>Small steps add up.</strong>
            <span>You're building better money habits every day.</span>
          </div>
          <button className="profile-button" onClick={handleLogout} type="button">
            <span className="avatar">{initials || 'U'}</span>
            <span className="profile-copy">
              <strong>{user?.name || 'Your account'}</strong>
              <span>Sign out</span>
            </span>
            <span className="signout-icon" aria-hidden="true">↗</span>
          </button>
        </div>
      </aside>
      <main className="main-panel">
        <Outlet />
      </main>
    </div>
  );
}

export default AppLayout;
