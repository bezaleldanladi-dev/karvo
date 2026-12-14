import { FirebaseError } from 'firebase/app';
import {
  applyActionCode,
  browserLocalPersistence,
  browserSessionPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getRedirectResult,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile,
  verifyPasswordResetCode,
  type User,
} from 'firebase/auth';
import { auth, getActionCodeSettings, googleProvider } from '../firebase';

export type GoogleSignInOutcome =
  | { status: 'signed_in'; user: User }
  | { status: 'redirecting' };

function isEmbeddedIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

export function mapFirebaseAuthError(error: unknown, fallback?: string): string {
  if (error instanceof FirebaseError || (typeof error === 'object' && error !== null && 'code' in error)) {
    const code = String((error as { code?: unknown }).code || '').toLowerCase();
    switch (code) {
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/missing-email':
        return 'Please enter your email address.';
      case 'auth/missing-password':
        return 'Please enter your password.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Contact KARVO support for assistance.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Incorrect email or password. Please check your credentials and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try signing in or resetting your password.';
      case 'auth/weak-password':
        return 'Password is too weak. Use at least 6 characters with letters and numbers.';
      case 'auth/operation-not-allowed':
        return 'This sign-in method is not enabled yet in Firebase Authentication.';
      case 'auth/unauthorized-domain':
        return 'This domain is not authorized for Firebase sign-in yet. Add karvo.org and www.karvo.org to Firebase Authorized Domains.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in window was closed before completion. Please try again.';
      case 'auth/popup-blocked':
        return 'Your browser blocked the Google sign-in popup. Allow popups or continue via redirect.';
      case 'auth/cancelled-popup-request':
        return 'Another sign-in request is already open. Please finish or close it first.';
      case 'auth/account-exists-with-different-credential':
        return 'An account already exists with the same email using a different sign-in method.';
      case 'auth/too-many-requests':
        return 'Too many attempts detected. Please wait a few minutes and try again.';
      case 'auth/network-request-failed':
        return 'Network error while reaching authentication servers. Check your connection and retry.';
      case 'auth/requires-recent-login':
        return 'For your security, please re-authenticate before completing this sensitive action.';
      case 'auth/expired-action-code':
        return 'This link has expired. Please request a fresh verification or password reset email.';
      case 'auth/invalid-action-code':
        return 'This link is invalid or has already been used. Request a new email link.';
      default:
        break;
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message.replace(/^Firebase:\s*/i, '').replace(/\s*\(auth\/[^)]+\)\.?$/i, '').trim() ||
      fallback ||
      'Authentication failed. Please try again.';
  }
  return fallback || 'Authentication failed. Please try again.';
}

export async function applySessionPersistence(rememberMe: boolean): Promise<void> {
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
}

export async function registerWithEmail(params: {
  name: string;
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<User> {
  await applySessionPersistence(params.rememberMe ?? true);
  const credential = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  if (params.name.trim()) {
    await updateProfile(credential.user, { displayName: params.name.trim() });
  }
  try {
    await sendEmailVerification(credential.user, getActionCodeSettings('/verify-email'));
  } catch (err) {
    console.warn('Initial verification email send notice:', mapFirebaseAuthError(err));
  }
  return credential.user;
}

export async function loginWithEmail(params: {
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<User> {
  await applySessionPersistence(params.rememberMe ?? true);
  const credential = await signInWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  return credential.user;
}

export async function loginWithGoogle(rememberMe = true): Promise<GoogleSignInOutcome> {
  await applySessionPersistence(rememberMe);
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { status: 'signed_in', user: result.user };
  } catch (error) {
    const code =
      error instanceof FirebaseError || (typeof error === 'object' && error !== null && 'code' in error)
        ? String((error as { code?: unknown }).code || '')
        : '';

    const shouldFallbackToRedirect =
      !isEmbeddedIframe() &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        (isMobileBrowser() && code === 'auth/cancelled-popup-request'));

    if (shouldFallbackToRedirect) {
      await signInWithRedirect(auth, googleProvider);
      return { status: 'redirecting' };
    }
    throw error;
  }
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}

export async function resendVerificationEmail(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in first to send a verification email.');
  }
  await sendEmailVerification(currentUser, getActionCodeSettings('/verify-email'));
}

export async function reloadCurrentUser(): Promise<User | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  await reload(currentUser);
  return auth.currentUser;
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim(), getActionCodeSettings('/reset-password'));
}

export async function verifyResetCode(oobCode: string): Promise<string> {
  return verifyPasswordResetCode(auth, oobCode);
}

export async function confirmResetPassword(oobCode: string, newPassword: string): Promise<void> {
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function applyEmailVerificationCode(oobCode: string): Promise<void> {
  await applyActionCode(auth, oobCode);
  if (auth.currentUser) {
    await reload(auth.currentUser);
  }
}

export async function updateAccountPassword(params: {
  currentPassword?: string;
  newPassword: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('You must be signed in to update your password.');
  }
  const hasPasswordProvider = currentUser.providerData.some((p) => p.providerId === 'password');
  if (hasPasswordProvider && currentUser.email && params.currentPassword) {
    const credential = EmailAuthProvider.credential(currentUser.email, params.currentPassword);
    await reauthenticateWithCredential(currentUser, credential);
  }
  await updatePassword(currentUser, params.newPassword);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function deleteAuthenticatedUser(currentPassword?: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  try {
    await deleteUser(currentUser);
  } catch (error) {
    const code =
      error instanceof FirebaseError || (typeof error === 'object' && error !== null && 'code' in error)
        ? String((error as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/requires-recent-login') {
      const hasPasswordProvider = currentUser.providerData.some((p) => p.providerId === 'password');
      if (hasPasswordProvider && currentUser.email && currentPassword) {
        const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(currentUser, credential);
        await deleteUser(currentUser);
        return;
      }
      const hasGoogleProvider = currentUser.providerData.some(
        (p) => p.providerId === 'google.com'
      );
      if (hasGoogleProvider) {
        await reauthenticateWithPopup(currentUser, googleProvider);
        await deleteUser(currentUser);
        return;
      }
    }
    throw error;
  }
}
