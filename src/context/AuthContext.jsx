import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const AVATAR_OPTIONS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=200&q=80"
];

const INITIAL_ASOBUILDS_ACCOUNT = {
  id: 'usr-asobuilds',
  name: 'Asobuilds',
  email: 'agenesunday143@gmail.com',
  password: 'Aso123',
  avatar: AVATAR_OPTIONS[1],
  plan: 'VIP All-Access Pass',
  role: 'Owner & Member',
  createdAt: new Date().toISOString()
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('asofree_current_user');
      if (saved) {
        return JSON.parse(saved);
      }
      return INITIAL_ASOBUILDS_ACCOUNT;
    } catch {
      return INITIAL_ASOBUILDS_ACCOUNT;
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'register'
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('asofree_current_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('asofree_current_user');
      }
    } catch (e) {
      console.error(e);
    }
  }, [currentUser]);

  const openAuthModal = (mode = 'login') => {
    setAuthModalMode(mode);
    setAuthError(null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError(null);
  };

  // Register New User via Backend API
  const register = async ({ name, email, password, avatar }) => {
    setAuthError(null);
    if (!name || !email || !password) {
      setAuthError('Please fill in all required fields.');
      return false;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, avatar })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Registration failed.');
        return false;
      }

      setCurrentUser(data.user);
      closeAuthModal();
      return true;
    } catch {
      // Fallback local registration if backend offline
      const newUser = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        avatar: avatar || AVATAR_OPTIONS[0],
        plan: 'Free Unlimited HD',
        role: 'Member',
        createdAt: new Date().toISOString()
      };
      setCurrentUser(newUser);
      closeAuthModal();
      return true;
    }
  };

  // Log In Existing User via Backend API
  const login = async ({ email, password }) => {
    setAuthError(null);
    if (!email || !password) {
      setAuthError('Email and password are required.');
      return false;
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Invalid email or password.');
        return false;
      }

      setCurrentUser(data.user);
      closeAuthModal();
      return true;
    } catch {
      if (email.trim().toLowerCase() === INITIAL_ASOBUILDS_ACCOUNT.email.toLowerCase() && password === INITIAL_ASOBUILDS_ACCOUNT.password) {
        setCurrentUser(INITIAL_ASOBUILDS_ACCOUNT);
        closeAuthModal();
        return true;
      }
      setAuthError('Invalid credentials or server offline.');
      return false;
    }
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const updateProfile = async ({ name, avatar, plan }) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/user/profile/${currentUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, avatar, plan })
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setCurrentUser(data.user);
      }
    } catch {
      const updated = { 
        ...currentUser, 
        name: name || currentUser.name, 
        avatar: avatar || currentUser.avatar,
        plan: plan || currentUser.plan
      };
      setCurrentUser(updated);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: Boolean(currentUser),
        isAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        authError,
        openAuthModal,
        closeAuthModal,
        register,
        login,
        logout,
        updateProfile,
        avatarOptions: AVATAR_OPTIONS
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
