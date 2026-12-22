import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="logo">Sweety</span>
          <nav>
            <NavLink to="/" end>
              Readings
            </NavLink>
            <NavLink to="/reports">Reports</NavLink>
          </nav>
          <span className="user-name">{user.name}</span>
          <button type="button" className="link" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
