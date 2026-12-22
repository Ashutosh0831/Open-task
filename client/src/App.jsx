import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Readings from './pages/Readings';
import Register from './pages/Register';
import Reports from './pages/Reports';

function LoggedIn() {
  const { user } = useAuth();
  return user ? <Layout /> : <Navigate to="/login" replace />;
}

function LoggedOut() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  const { loading, authError } = useAuth();
  if (loading) return <p className="page-loading">Loading…</p>;

  return (
    <>
      {authError && (
        <p className="form-error" role="alert">
          {authError}
        </p>
      )}
      <Routes>
        <Route element={<LoggedOut />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route element={<LoggedIn />}>
          <Route path="/" element={<Readings />} />
          <Route path="/reports" element={<Reports />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
