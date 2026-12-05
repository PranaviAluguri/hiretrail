import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import api from './api/client';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import ListView from './pages/ListView';
import BoardView from './pages/BoardView';
import Resumes from './pages/Resumes';
import ResumeEditor from './pages/ResumeEditor';

function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  // Wake a sleeping free-tier backend as soon as the site opens
  useEffect(() => {
    api.get('/health').catch(() => {});
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<ListView />} />
              <Route path="/board" element={<BoardView />} />
              <Route path="/resumes" element={<Resumes />} />
              <Route path="/resumes/new" element={<ResumeEditor />} />
              <Route path="/resumes/:id" element={<ResumeEditor />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
