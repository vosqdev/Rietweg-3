import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
  Auth,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  Firestore,
} from 'firebase/firestore';
const firebaseConfig = {
  apiKey: 'AIzaSyD6Y1pUrIo4nucDkDMq3Ak_v62oUx_gH5I',
  authDomain: 'gen-lang-client-0453551289.firebaseapp.com',
  projectId: 'gen-lang-client-0453551289',
  storageBucket: 'gen-lang-client-0453551289.firebasestorage.app',
  messagingSenderId: '87418842984',
  appId: '1:87418842984:web:637608ec6ff950c34db0dd',
  firestoreDatabaseId: 'rietweg',
};

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
} catch (error) {
  console.error('Firebase initialization failed:', error);
}

export const auth = authInstance;
export const db = dbInstance;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = logFirestoreError(error, operationType, path);
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'plangebied', 'main'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

// Enige geautoriseerde Google-beheerder
export const AUTHORIZED_ADMIN_EMAIL = 'vosqdevelopment@gmail.com';

export interface AdminUserInfo {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
}

function isGoogleProviderUser(user: User): boolean {
  return (user.providerData || []).some((p) => p.providerId === 'google.com');
}

export function verifyAdminUser(user: User | null): AdminUserInfo | null {
  if (!user || !user.email || !user.emailVerified || !isGoogleProviderUser(user)) {
    return null;
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  if (normalizedEmail !== AUTHORIZED_ADMIN_EMAIL) {
    return null;
  }

  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || user.email,
    photoURL: user.photoURL,
  };
}

export async function signInAdminWithGoogle(): Promise<{
  ok: boolean;
  user?: AdminUserInfo;
  error?: string;
}> {
  if (!auth) {
    return {
      ok: false,
      error: 'Google-authenticatie is momenteel niet beschikbaar in deze browseromgeving.',
    };
  }
  try {
    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, googleProvider);
    const verifiedAdmin = verifyAdminUser(result.user);

    if (!verifiedAdmin) {
      const attemptedEmail = result.user?.email || 'dit account';
      await signOut(auth);
      return {
        ok: false,
        error: `Toegang geweigerd: het Google-account (${attemptedEmail}) is niet geautoriseerd als beheerder.`,
      };
    }

    return { ok: true, user: verifiedAdmin };
  } catch (error: unknown) {
    console.error('Google sign-in error:', error);
    const code = (error as { code?: string })?.code || '';
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return {
        ok: false,
        error: 'Het Google-inlogvenster is gesloten voordat het inloggen was afgerond.',
      };
    }
    if (code === 'auth/popup-blocked') {
      return {
        ok: false,
        error: 'Pop-ups worden geblokkeerd door je browser. Sta pop-ups toe om met Google in te loggen.',
      };
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        ok: false,
        error: `Het domein "${hostname || 'deze website'}" staat nog niet bij de geautoriseerde domeinen in Firebase Authentication. Voeg "${hostname || 'dit domein'}" toe in Firebase Console → Authentication → Settings → Authorized domains (project: ${firebaseConfig.projectId}).`,
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        ok: false,
        error: 'Inloggen met Google is nog niet ingeschakeld in Firebase Console → Authentication → Sign-in method.',
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        ok: false,
        error: 'Netwerkfout bij verbinden met Google. Controleer je internetverbinding of schakel een eventuele adblocker tijdelijk uit.',
      };
    }
    if (code.includes('api-key')) {
      return {
        ok: false,
        error: 'De Firebase API-sleutel is ongeldig of geblokkeerd voor dit domein. Controleer de API-sleutel in Google Cloud Console.',
      };
    }
    return {
      ok: false,
      error: `Inloggen met Google is mislukt${code ? ` (${code})` : ''}. Probeer het opnieuw.`,
    };
  }
}

export async function signOutAdmin(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeAdminAuth(
  callback: (adminUser: AdminUserInfo | null) => void
): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  try {
    return onAuthStateChanged(
      auth,
      (user) => {
        const verified = verifyAdminUser(user);
        if (user && !verified && auth) {
          void signOut(auth);
        }
        callback(verified);
      },
      (error) => {
        console.warn('Auth state listener warning:', error);
        callback(null);
      }
    );
  } catch (error) {
    console.warn('Could not subscribe to admin auth:', error);
    callback(null);
    return () => {};
  }
}
