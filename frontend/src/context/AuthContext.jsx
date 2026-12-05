import { createContext, useContext, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ht_user'));
    } catch {
      return null;
    }
  });

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('ht_token', data.token);
    localStorage.setItem('ht_user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const register = (name, email, password) => api.post('/auth/register', { name, email, password });

  const logout = () => {
    localStorage.removeItem('ht_token');
    localStorage.removeItem('ht_user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}
