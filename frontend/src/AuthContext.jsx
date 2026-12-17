import { createContext, useContext, useState, useCallback } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const KEY = 'salalivre-auth';
function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(load);

  const save = useCallback((data) => {
    setAuth(data);
    try {
      data.token ? localStorage.setItem(KEY, JSON.stringify(data)) : localStorage.removeItem(KEY);
    } catch {
      /* storage indisponível: a sessão dura só até fechar o separador */
    }
  }, []);

  const login = async (email, password) =>
    save(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (name, email, password) =>
    save(await api('/auth/register', { method: 'POST', body: { name, email, password } }));
  const logout = () => save({ token: null, user: null });

  return (
    <AuthContext.Provider value={{ ...auth, login, register, logout }}>{children}</AuthContext.Provider>
  );
}
