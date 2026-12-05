// Client-side UI convenience lock only (salted SHA-256 in localStorage; does not replace backend auth).
const STORAGE_PREFIXES = {
  app: 'myspend_app_lock_v1_',
  intimacy: 'myspend_intimacy_lock_v1_',
};

function getStoragePrefix(scope = 'app') {
  return STORAGE_PREFIXES[scope] || STORAGE_PREFIXES.app;
}

function toBase64Url(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(base64Url) {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomBytes(length = 16) {
  const arr = new Uint8Array(length);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i += 1) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return arr;
}

export function generateSalt() {
  return toBase64Url(randomBytes(16));
}

export async function hashPin(pin, salt) {
  const input = `${salt}:${String(pin)}`;
  if (window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    return toBase64Url(digest);
  }
  // Fallback key-stretched hash when crypto.subtle is unavailable (e.g. non-HTTPS LAN IP)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let round = 0; round < 10000; round += 1) {
    for (let i = 0; i < input.length; i += 1) {
      const c = input.charCodeAt(i) ^ (round & 0xff);
      h1 = Math.imul(h1 ^ c, 0x01000193);
      h2 = Math.imul(h2 ^ (c + round), 0x85ebca6b);
    }
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}`;
}

export async function isBiometricSupported() {
  try {
    if (
      typeof window === 'undefined' ||
      !window.isSecureContext ||
      !window.PublicKeyCredential ||
      !navigator.credentials
    ) {
      return false;
    }
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return false;
  } catch {
    return false;
  }
}

export async function registerBiometricCredential(user) {
  const supported = await isBiometricSupported();
  if (!supported) {
    throw new Error(
      'Fingerprint / biometric unlock requires HTTPS (or localhost) and a device with biometrics enabled.'
    );
  }

  const userIdBytes = new TextEncoder().encode(String(user?.id || 'local-user'));
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: {
        name: 'my₹spend',
        id: window.location.hostname,
      },
      user: {
        id: userIdBytes,
        name: user?.email || user?.name || 'user@myspend',
        displayName: user?.name || 'my₹spend User',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  });

  if (!credential?.rawId) {
    throw new Error('Could not register biometric credential.');
  }

  return toBase64Url(credential.rawId);
}

export async function verifyBiometricCredential(credentialId) {
  const supported = await isBiometricSupported();
  if (!supported || !credentialId) {
    throw new Error('Biometric unlock is not available on this device.');
  }

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: randomBytes(32),
      rpId: window.location.hostname,
      allowCredentials: [
        {
          type: 'public-key',
          id: fromBase64Url(credentialId),
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    },
  });

  return Boolean(assertion);
}

export function loadUserAppLockConfig(userId, scope = 'app') {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(`${getStoragePrefix(scope)}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveUserAppLockConfig(userId, config, scope = 'app') {
  if (!userId) return;
  const key = `${getStoragePrefix(scope)}${userId}`;
  try {
    if (!config) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

const ATTEMPTS_PREFIX = 'myspend_lock_attempts_v1_';
const MAX_FREE_ATTEMPTS = 5;
const BASE_COOLDOWN_MS = 30 * 1000;

export function getPinCooldownRemainingMs(userId, scope = 'app') {
  if (!userId) return 0;
  try {
    const raw = localStorage.getItem(`${ATTEMPTS_PREFIX}${scope}_${userId}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const lockedUntil = Number(parsed?.lockedUntil || 0);
    return Math.max(0, lockedUntil - Date.now());
  } catch {
    return 0;
  }
}

export function recordPinFailure(userId, scope = 'app') {
  if (!userId) return 0;
  const key = `${ATTEMPTS_PREFIX}${scope}_${userId}`;
  try {
    const raw = localStorage.getItem(key);
    const prev = raw ? JSON.parse(raw) : {};
    const attempts = Number(prev?.attempts || 0) + 1;
    let lockedUntil = 0;
    if (attempts >= MAX_FREE_ATTEMPTS) {
      const multiplier = Math.min(4, attempts - MAX_FREE_ATTEMPTS + 1);
      lockedUntil = Date.now() + BASE_COOLDOWN_MS * multiplier;
    }
    localStorage.setItem(key, JSON.stringify({ attempts, lockedUntil }));
    return lockedUntil ? Math.max(0, lockedUntil - Date.now()) : 0;
  } catch {
    return 0;
  }
}

export function clearPinFailures(userId, scope = 'app') {
  if (!userId) return;
  try {
    localStorage.removeItem(`${ATTEMPTS_PREFIX}${scope}_${userId}`);
  } catch {
    // Ignore storage errors
  }
}
