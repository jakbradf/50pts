import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Loading } from './components/ui';
import Landing from './pages/Landing';
import Home from './pages/Home';
import LogActivity from './pages/LogActivity';
import Activities from './pages/Activities';
import CreateGroup from './pages/CreateGroup';
import Group from './pages/Group';
import Join from './pages/Join';

function Gate({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Landing next={location.pathname} />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app">
          <Gate>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/log" element={<LogActivity />} />
              <Route path="/log/:id" element={<LogActivity />} />
              <Route path="/activities" element={<Activities />} />
              <Route path="/groups/new" element={<CreateGroup />} />
              <Route path="/g/:id" element={<Group />} />
              <Route path="/join" element={<Join />} />
              <Route path="/join/:code" element={<Join />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Gate>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
