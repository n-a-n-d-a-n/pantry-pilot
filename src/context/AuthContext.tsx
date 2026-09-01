import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../lib/firebase';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  isAnonymous?: boolean;
}

interface AuthContextType {
  user: AppUser | User | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name?: string) => Promise<void>;
  signInWithDemo: (customName?: string, customEmail?: string) => void;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_USER_KEY = 'pantrypilot_local_user_session';

function mapAuthError(error: any): string {
  const code = error?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is currently disabled in your Firebase project. To enable it, open Firebase Console > Authentication > Sign-in method > Email/Password. Or use "Instant Demo Access" below!';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again or create a new account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again in a few moments.';
    case 'auth/unauthorized-domain':
      return 'Unauthorized domain error: pantrypilot-1.ai.studio must be added to Authorized Domains in Firebase Authentication Settings. Or use "Instant Demo Access" below!';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check local demo session first if available
    const savedLocalUser = localStorage.getItem(LOCAL_USER_KEY);
    if (savedLocalUser) {
      try {
        const parsed = JSON.parse(savedLocalUser);
        if (parsed?.uid) {
          setUser(parsed);
          setLoading(false);
        }
      } catch (e) {
        localStorage.removeItem(LOCAL_USER_KEY);
      }
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        // Real Firebase user logged in
        localStorage.removeItem(LOCAL_USER_KEY);
        setUser(currentUser);
        testFirestoreConnection(currentUser.uid).catch(() => {});
      } else if (!localStorage.getItem(LOCAL_USER_KEY)) {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearError = () => setError(null);

  const signInWithDemo = (customName?: string, customEmail?: string) => {
    setError(null);
    const demoUser: AppUser = {
      uid: 'demo_vegetarian_user',
      displayName: customName || 'Pantry Chef',
      email: customEmail || 'chef@pantrypilot.local',
      isAnonymous: true,
    };
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  };

  const handleSignInWithGoogle = async () => {
    try {
      setError(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Google sign in error:', err);
      const friendly = mapAuthError(err);
      setError(friendly);
      throw err;
    }
  };

  const handleSignInWithEmail = async (email: string, pass: string) => {
    try {
      setError(null);
      await signInWithEmailAndPassword(auth, email.trim(), pass);
    } catch (err: any) {
      console.error('Email sign in error:', err);
      const friendly = mapAuthError(err);
      setError(friendly);
      // If operation is disabled in Firebase, auto-fallback to local session with the user's entered email
      if (err?.code === 'auth/operation-not-allowed') {
        const fallbackName = email.split('@')[0];
        signInWithDemo(fallbackName, email.trim());
        return;
      }
      throw new Error(friendly);
    }
  };

  const handleSignUpWithEmail = async (email: string, pass: string, name?: string) => {
    try {
      setError(null);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      if (name && cred.user) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
    } catch (err: any) {
      console.error('Email sign up error:', err);
      const friendly = mapAuthError(err);
      setError(friendly);
      // If operation is disabled in Firebase, auto-fallback to local session with the user's entered name and email
      if (err?.code === 'auth/operation-not-allowed') {
        signInWithDemo(name || email.split('@')[0], email.trim());
        return;
      }
      throw new Error(friendly);
    }
  };

  const handleLogOut = async () => {
    try {
      setError(null);
      localStorage.removeItem(LOCAL_USER_KEY);
      setUser(null);
      await signOut(auth);
    } catch (err: any) {
      console.error('Sign out error:', err);
      localStorage.removeItem(LOCAL_USER_KEY);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        clearError,
        signInWithGoogle: handleSignInWithGoogle,
        signInWithEmail: handleSignInWithEmail,
        signUpWithEmail: handleSignUpWithEmail,
        signInWithDemo,
        logOut: handleLogOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
