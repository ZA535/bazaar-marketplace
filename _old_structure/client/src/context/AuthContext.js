import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { TOKEN_KEY, errMsg } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      toast.error('Please log in again.');
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const signIn = useCallback((session) => {
    localStorage.setItem(TOKEN_KEY, session.token);
    setUser(session.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    navigate('/');
  }, [navigate]);

  const patchUser = useCallback((patch) => setUser((u) => (u ? { ...u, ...patch } : u)), []);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    return data.user;
  }, []);

  /** Sends guests to login and brings them back afterwards. Returns true if logged in. */
  const requireLogin = useCallback(() => {
    if (user) return true;
    toast('Please log in to continue', { icon: '🔒' });
    navigate('/login', { state: { from: location.pathname + location.search } });
    return false;
  }, [user, navigate, location]);

  const addToCart = useCallback(
    async (productId, quantity = 1, selectedOptions = []) => {
      if (!requireLogin()) return false;
      try {
        const { data } = await api.post('/cart', { productId, quantity, selectedOptions });
        patchUser({ cartCount: data.cartCount });
        toast.success(data.message);
        return true;
      } catch (err) {
        toast.error(errMsg(err));
        return false;
      }
    },
    [requireLogin, patchUser]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!requireLogin()) return;
      try {
        const { data } = await api.post(`/wishlist/${productId}`);
        patchUser({ wishlist: data.wishlist });
        toast.success(data.message);
      } catch (err) {
        toast.error(errMsg(err));
      }
    },
    [requireLogin, patchUser]
  );

  const value = useMemo(
    () => ({ user, loading, signIn, logout, patchUser, refreshUser, requireLogin, addToCart, toggleWishlist }),
    [user, loading, signIn, logout, patchUser, refreshUser, requireLogin, addToCart, toggleWishlist]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
