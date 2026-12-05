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

const SCOPE = 'intimacy';
const SESSION_UNLOCK_PREFIX = 'myspend_intimacy_unlocked_v1_';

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
};

export const useIntimacyLockStore = create((set, get) => ({
  activeUserId: null,
  ...INITIAL_CONFIG,
  isLocked: false,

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
      });
      return;
    }

    if (prevUserId === userId) return;

    const saved = loadUserAppLockConfig(userId, SCOPE);
    if (saved?.enabled && saved?.pinHash) {
      set({
        activeUserId: userId,
        enabled: true,
        pinHash: saved.pinHash,
        pinSalt: saved.pinSalt || '',
        biometricEnabled: Boolean(saved.biometricEnabled && saved.credentialId),
        credentialId: saved.credentialId || '',
        isLocked: !isSessionUnlocked(userId),
      });
    } else {
      set({
        activeUserId: userId,
        ...INITIAL_CONFIG,
        isLocked: false,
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
    };

    saveUserAppLockConfig(userId, nextConfig, SCOPE);
    setSessionUnlocked(userId, true);
    set({
      activeUserId: userId,
      ...nextConfig,
      isLocked: false,
    });
  },

  disableLock: (userId) => {
    const targetId = userId || get().activeUserId;
    if (targetId) {
      saveUserAppLockConfig(targetId, null, SCOPE);
      setSessionUnlocked(targetId, false);
    }
    set({
      ...INITIAL_CONFIG,
      isLocked: false,
    });
  },

  enableBiometric: async (user) => {
    const targetId = user?.id || get().activeUserId;
    if (!targetId) throw new Error('No active user.');
    if (!get().enabled) {
      throw new Error('Set up an Intimacy Vault PIN first before enabling fingerprint unlock.');
    }

    const credentialId = await registerBiometricCredential(user);
    const current = get();
    const nextConfig = {
      enabled: current.enabled,
      pinHash: current.pinHash,
      pinSalt: current.pinSalt,
      biometricEnabled: true,
      credentialId,
    };

    saveUserAppLockConfig(targetId, nextConfig, SCOPE);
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
    };
    if (targetId && current.enabled) {
      saveUserAppLockConfig(targetId, nextConfig, SCOPE);
    }
    set({
      biometricEnabled: false,
      credentialId: '',
    });
  },

  unlockWithPin: async (pin) => {
    const { enabled, pinHash, pinSalt, activeUserId } = get();
    if (!enabled || !pinHash) {
      set({ isLocked: false });
      return true;
    }
    const remainingMs = getPinCooldownRemainingMs(activeUserId, SCOPE);
    if (remainingMs > 0) {
      throw new Error(`Too many failed attempts. Try again in ${Math.ceil(remainingMs / 1000)}s.`);
    }
    const candidateHash = await hashPin(String(pin || '').trim(), pinSalt);
    if (candidateHash !== pinHash) {
      const cooldownMs = recordPinFailure(activeUserId, SCOPE);
      if (cooldownMs > 0) {
        throw new Error(`Too many failed attempts. Try again in ${Math.ceil(cooldownMs / 1000)}s.`);
      }
      return false;
    }
    clearPinFailures(activeUserId, SCOPE);
    setSessionUnlocked(activeUserId, true);
    set({ isLocked: false });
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
      set({ isLocked: false });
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
}));
