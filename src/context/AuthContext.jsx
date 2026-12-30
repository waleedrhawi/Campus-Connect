import { createContext, useContext, useEffect, useMemo, useState } from "react";
import * as api from "../api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!api.getToken());

  useEffect(() => {
    api.setSessionExpiredHandler(() => {
      api.setToken(null);
      setUser(null);
    });
    if (!api.getToken()) return;
    api
      .getMe()
      .then(setUser)
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const value = useMemo(() => {
    const start = ({ token, user }) => {
      api.setToken(token);
      setUser(user);
      return user;
    };
    return {
      user,
      ready,
      isAdmin: user?.role === "admin",
      login: async (values) => start(await api.login(values)),
      signup: async (values) => start(await api.signup(values)),
      saveProfile: async (values) => setUser(await api.updateMe(values)),
      logout: () => {
        api.setToken(null);
        setUser(null);
      },
    };
  }, [user, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
