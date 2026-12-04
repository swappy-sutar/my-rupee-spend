import { create } from 'zustand';
import {
  generateSalt,
  hashPin,
  loadUserAppLockConfig,
  registerBiometricCredential,
  saveUserAppLockConfig,
  verifyBiometricCredential,
} from '../utils/appLock';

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
        isLocked: true,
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
    const { enabled, pinHash, pinSalt } = get();
    if (!enabled || !pinHash) {
      set({ isLocked: false });
      return true;
    }
    const candidateHash = await hashPin(String(pin || '').trim(), pinSalt);
    if (candidateHash !== pinHash) {
      return false;
    }
    set({ isLocked: false, lastBackgroundAt: null });
    return true;
  },

  unlockWithBiometric: async () => {
    const { enabled, biometricEnabled, credentialId } = get();
    if (!enabled || !biometricEnabled || !credentialId) {
      throw new Error('Fingerprint unlock is not enabled.');
    }
    const ok = await verifyBiometricCredential(credentialId);
    if (ok) {
      set({ isLocked: false, lastBackgroundAt: null });
    }
    return ok;
  },

  lockNow: () => {
    if (get().enabled) {
      set({ isLocked: true });
    }
  },

  markBackgrounded: () => {
    const { enabled, autoLockMode, isLocked } = get();
    if (!enabled || isLocked) return;
    if (autoLockMode === 'immediate') {
      set({ isLocked: true, lastBackgroundAt: Date.now() });
    } else if (autoLockMode === '1m') {
      set({ lastBackgroundAt: Date.now() });
    }
  },

  checkForegroundLock: () => {
    const { enabled, autoLockMode, lastBackgroundAt, isLocked } = get();
    if (!enabled || isLocked) return;
    if (autoLockMode === '1m' && lastBackgroundAt) {
      if (Date.now() - lastBackgroundAt >= 60 * 1000) {
        set({ isLocked: true, lastBackgroundAt: null });
        return;
      }
    }
    set({ lastBackgroundAt: null });
  },
}));
