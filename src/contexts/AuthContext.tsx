import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { BOOTSTRAP_ADMIN_EMAIL } from '../constants';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { UserProfile } from '../types';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthAndProfile: () => Promise<void>;
  updateFullName: (fullName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const syncUserRecords = useCallback(async (user: User | null) => {
    if (!user) {
      setUserProfile(null);
      setIsAdmin(false);
      return;
    }

    const userPath = `users/${user.uid}`;
    let profileData: UserProfile | null = null;
    try {
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      const providerId = user.providerData?.[0]?.providerId || 'password';
      if (userSnap.exists()) {
        const data = userSnap.data() as UserProfile;
        const currentCount = typeof data.loginCount === 'number' ? data.loginCount : 0;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            lastLoginAt: serverTimestamp(),
            loginCount: currentCount + 1,
            authProvider: providerId,
            updatedAt: serverTimestamp(),
          });
          profileData = {
            ...data,
            loginCount: currentCount + 1,
            authProvider: providerId,
          };
        } catch {
          profileData = data;
        }
      } else {
        const fallbackName =
          user.displayName?.trim() ||
          user.email?.split('@')[0] ||
          'Directory Member';
        const cleanEmail =
          user.email && user.email.includes('@')
            ? user.email.trim()
            : `${user.uid.slice(0, 20)}@directory.internal`;
        const newProfile = {
          uid: user.uid,
          fullName: fallbackName.slice(0, 100),
          email: cleanEmail.slice(0, 200),
          role: 'user' as const,
          status: 'active' as const,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
          loginCount: 1,
          authProvider: providerId,
        };
        await setDoc(doc(db, 'users', user.uid), newProfile);
        const createdSnap = await getDoc(doc(db, 'users', user.uid));
        profileData = createdSnap.exists() ? (createdSnap.data() as UserProfile) : null;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    let adminFlag = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) {
        adminFlag = true;
      } else if (
        user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
        user.emailVerified
      ) {
        adminFlag = true;
      }
    } catch {
      adminFlag =
        user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
        user.emailVerified;
    }

    setUserProfile(profileData);
    setIsAdmin(adminFlag);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await syncUserRecords(user).catch((err) => {
          console.error('Failed to sync profile:', err);
        });
      } else {
        setUserProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [syncUserRecords]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    await syncUserRecords(credential.user);
  }, [syncUserRecords]);

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      const cleanName = fullName.trim().slice(0, 100);
      const cleanEmail = email.trim();
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(credential.user, { displayName: cleanName });

      const userPath = `users/${credential.user.uid}`;
      try {
        await setDoc(doc(db, 'users', credential.user.uid), {
          uid: credential.user.uid,
          fullName: cleanName,
          email: cleanEmail.slice(0, 200),
          role: 'user',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, userPath);
      }

      try {
        await sendEmailVerification(credential.user);
      } catch {
        // Verification email delivery failure should not block account creation
      }

      await syncUserRecords(credential.user);
    },
    [syncUserRecords],
  );

  const loginWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    await syncUserRecords(credential.user);
  }, [syncUserRecords]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUserProfile(null);
    setIsAdmin(false);
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('No signed-in user found.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAuthAndProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setFirebaseUser(refreshed);
    await syncUserRecords(refreshed);
  }, [syncUserRecords]);

  const updateFullName = useCallback(
    async (fullName: string) => {
      if (!auth.currentUser) {
        throw new Error('Please sign in first.');
      }
      const cleanName = fullName.trim().slice(0, 100);
      await updateProfile(auth.currentUser, { displayName: cleanName });
      const userPath = `users/${auth.currentUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          fullName: cleanName,
          updatedAt: serverTimestamp(),
        });
        await syncUserRecords(auth.currentUser);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    },
    [syncUserRecords],
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        userProfile,
        isAdmin,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        sendResetEmail,
        resendVerificationEmail,
        refreshAuthAndProfile,
        updateFullName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
