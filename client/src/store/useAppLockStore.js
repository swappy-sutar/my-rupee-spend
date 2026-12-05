import { create } from 'zustand';
import {
  clearPinFailures,
  generateSalt,
  getPinCooldownRemainingMs,
  hashPin,
  loadUserAppLockConfig,
  recordPinFailure,
  registerBiometricCredential,
  saveUserAppLockConfig,
  verifyBiometricCredential,
} from '../utils/appLock';

const SESSION_UNLOCK_PREFIX = 'myspend_app_unlocked_v1_';

function isSessionUnlocked(userId) {
  if (!userId) return false;
  try {
    return window.sessionStorage.getItem(`${SESSION_UNLOCK_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

function setSessionUnlocked(userId, unlocked) {
  if (!userId) return;
  try {
    if (unlocked) {
      window.sessionStorage.setItem(`${SESSION_UNLOCK_PREFIX}${userId}`, '1');
    } else {
      window.sessionStorage.removeItem(`${SESSION_UNLOCK_PREFIX}${userId}`);
    }
  } catch {
    // Ignore storage errors
  }
}

const INITIAL_CONFIG = {
  enabled: false,
  pinHash: '',
  pinSalt: '',
  biometricEnabled: false,
  credentialId: '',
  autoLockMode: '1m', // 'on_open' | '1m' | 'immediate'
};

export const useAppLockStore = create((set, get) => ({
  activeUserId: null,
  ...INITIAL_CONFIG,
  isLocked: false,
  lastBackgroundAt: null,

  syncForUser: (userId) => {
    const prevUserId = get().activeUserId;
    if (!userId) {
      if (prevUserId) {
        setSessionUnlocked(prevUserId, false);
      }
      set({
        activeUserId: null,
        ...INITIAL_CONFIG,
        isLocked: false,
        lastBackgroundAt: null,
      });
      return;
    }

    if (prevUserId === userId) return;

    const saved = loadUserAppLockConfig(userId);
    if (saved?.enabled && saved?.pinHash) {
      set({
        activeUserId: userId,
        enabled: true,
        pinHash: saved.pinHash,
        pinSalt: saved.pinSalt || '',
        biometricEnabled: Boolean(saved.biometricEnabled && saved.credentialId),
        credentialId: saved.credentialId || '',
        autoLockMode: saved.autoLockMode || '1m',
        isLocked: !isSessionUnlocked(userId),
        lastBackgroundAt: null,
      });
    } else {
      set({
        activeUserId: userId,
        ...INITIAL_CONFIG,
        isLocked: false,
        lastBackgroundAt: null,
      });
    }
  },

  enablePinLock: async (userId, pin) => {
    if (!userId) throw new Error('No active user.');
    const cleanPin = String(pin || '').trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      throw new Error('Passcode must be 4 to 6 digits.');
    }

    const salt = generateSalt();
    const pinHash = await hashPin(cleanPin, salt);
    const current = get();

    const nextConfig = {
      enabled: true,
      pinHash,
      pinSalt: salt,
      biometricEnabled: current.biometricEnabled,
      credentialId: current.credentialId,
      autoLockMode: current.autoLockMode || '1m',
    };

    saveUserAppLockConfig(userId, nextConfig);
    setSessionUnlocked(userId, true);
    set({
      activeUserId: userId,
      ...nextConfig,
      isLocked: false,
    });
  },

  disableAppLock: (userId) => {
    const targetId = userId || get().activeUserId;
    if (targetId) {
      saveUserAppLockConfig(targetId, null);
      setSessionUnlocked(targetId, false);
    }
    set({
      ...INITIAL_CONFIG,
      isLocked: false,
      lastBackgroundAt: null,
    });
  },

  enableBiometric: async (user) => {
    const targetId = user?.id || get().activeUserId;
    if (!targetId) throw new Error('No active user.');
    if (!get().enabled) {
      throw new Error('Set up an App Lock PIN first before enabling fingerprint unlock.');
    }

    const credentialId = await registerBiometricCredential(user);
    const current = get();
    const nextConfig = {
      enabled: current.enabled,
      pinHash: current.pinHash,
      pinSalt: current.pinSalt,
      biometricEnabled: true,
      credentialId,
      autoLockMode: current.autoLockMode || '1m',
    };

    saveUserAppLockConfig(targetId, nextConfig);
    set({
      biometricEnabled: true,
      credentialId,
    });
  },

  disableBiometric: (userId) => {
    const targetId = userId || get().activeUserId;
    const current = get();
    const nextConfig = {
      enabled: current.enabled,
      pinHash: current.pinHash,
      pinSalt: current.pinSalt,
      biometricEnabled: false,
      credentialId: '',
      autoLockMode: current.autoLockMode || '1m',
    };
    if (targetId && current.enabled) {
      saveUserAppLockConfig(targetId, nextConfig);
    }
    set({
      biometricEnabled: false,
      credentialId: '',
    });
  },

  setAutoLockMode: (userId, autoLockMode) => {
    const targetId = userId || get().activeUserId;
    const current = get();
    if (!current.enabled) {
      set({ autoLockMode });
      return;
    }
    const nextConfig = {
      enabled: current.enabled,
      pinHash: current.pinHash,
      pinSalt: current.pinSalt,
      biometricEnabled: current.biometricEnabled,
      credentialId: current.credentialId,
      autoLockMode,
    };
    if (targetId) {
      saveUserAppLockConfig(targetId, nextConfig);
    }
    set({ autoLockMode });
  },

  unlockWithPin: async (pin) => {
    const { enabled, pinHash, pinSalt, activeUserId } = get();
    if (!enabled || !pinHash) {
      set({ isLocked: false });
      return true;
    }
    const remainingMs = getPinCooldownRemainingMs(activeUserId, 'app');
    if (remainingMs > 0) {
      throw new Error(`Too many failed attempts. Try again in ${Math.ceil(remainingMs / 1000)}s.`);
    }
    const candidateHash = await hashPin(String(pin || '').trim(), pinSalt);
    if (candidateHash !== pinHash) {
      const cooldownMs = recordPinFailure(activeUserId, 'app');
      if (cooldownMs > 0) {
        throw new Error(`Too many failed attempts. Try again in ${Math.ceil(cooldownMs / 1000)}s.`);
      }
      return false;
    }
    clearPinFailures(activeUserId, 'app');
    setSessionUnlocked(activeUserId, true);
    set({ isLocked: false, lastBackgroundAt: null });
    return true;
  },

  unlockWithBiometric: async () => {
    const { enabled, biometricEnabled, credentialId, activeUserId } = get();
    if (!enabled || !biometricEnabled || !credentialId) {
      throw new Error('Fingerprint unlock is not enabled.');
    }
    const ok = await verifyBiometricCredential(credentialId);
    if (ok) {
      setSessionUnlocked(activeUserId, true);
      set({ isLocked: false, lastBackgroundAt: null });
    }
    return ok;
  },

  lockNow: () => {
    const { enabled, activeUserId } = get();
    if (enabled) {
      setSessionUnlocked(activeUserId, false);
      set({ isLocked: true });
    }
  },

  markBackgrounded: () => {
    const { enabled, autoLockMode, isLocked } = get();
    if (!enabled || isLocked) return;
    if (autoLockMode === 'immediate') {
      // Lock in-memory for app minimize/switch without clearing sessionStorage,
      // so a browser/PWA reload does not re-lock an already unlocked session.
      set({ isLocked: true, lastBackgroundAt: Date.now() });
    } else if (autoLockMode === '1m') {
      set({ lastBackgroundAt: Date.now() });
    }
  },

  checkForegroundLock: () => {
    const { enabled, autoLockMode, lastBackgroundAt, isLocked, activeUserId } = get();
    if (!enabled || isLocked) return;
    if (autoLockMode === '1m' && lastBackgroundAt) {
      if (Date.now() - lastBackgroundAt >= 60 * 1000) {
        setSessionUnlocked(activeUserId, false);
        set({ isLocked: true, lastBackgroundAt: null });
        return;
      }
    }
    set({ lastBackgroundAt: null });
  },
}));
