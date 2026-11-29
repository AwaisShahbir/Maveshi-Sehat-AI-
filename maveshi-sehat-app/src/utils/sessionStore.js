import { NativeModules } from 'react-native';

const { SessionStorage } = NativeModules;

// In-memory fallback if NativeModules.SessionStorage is absent
const memoryStore = new Map();

const storage = {
  async setItem(key, value) {
    if (SessionStorage && typeof SessionStorage.setItem === 'function') {
      try {
        return await SessionStorage.setItem(key, value);
      } catch (e) {
        console.warn('Native SessionStorage.setItem failed:', e.message);
      }
    }
    memoryStore.set(key, value);
    return true;
  },
  async getItem(key) {
    if (SessionStorage && typeof SessionStorage.getItem === 'function') {
      try {
        const val = await SessionStorage.getItem(key);
        return val != null ? val : null;
      } catch (e) {
        console.warn('Native SessionStorage.getItem failed:', e.message);
      }
    }
    return memoryStore.has(key) ? memoryStore.get(key) : null;
  },
  async removeItem(key) {
    if (SessionStorage && typeof SessionStorage.removeItem === 'function') {
      try {
        return await SessionStorage.removeItem(key);
      } catch (e) {
        console.warn('Native SessionStorage.removeItem failed:', e.message);
      }
    }
    memoryStore.delete(key);
    return true;
  }
};

const SESSION_STORAGE_KEY = '@maveshi_user_session';

// Inactivity threshold: 14 days without using the app
export const INACTIVITY_EXPIRY_DAYS = 14;
const INACTIVITY_EXPIRY_MS = INACTIVITY_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

/**
 * Persist active user session to storage
 * @param {Object} profileData - User profile object
 */
export const saveSession = async (profileData) => {
  if (!profileData || !profileData.userId) return false;
  try {
    const sessionPayload = {
      profile: profileData,
      lastActive: Date.now(),
      savedAt: Date.now()
    };
    await storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionPayload));
    return true;
  } catch (err) {
    console.warn('Failed to save session to storage:', err.message);
    return false;
  }
};

/**
 * Retrieve active session from storage if not expired
 * @returns {Promise<Object|null>} - Returns profile if session is valid, null if expired or not found
 */
export const getActiveSession = async () => {
  try {
    const raw = await storage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    const session = JSON.parse(raw);
    if (!session || !session.profile || !session.profile.userId) {
      await storage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    const lastActive = session.lastActive || session.savedAt || 0;
    const now = Date.now();
    const elapsed = now - lastActive;

    // Check inactivity expiration
    if (elapsed > INACTIVITY_EXPIRY_MS) {
      console.log(`Session expired due to inactivity (${Math.round(elapsed / (1000 * 60 * 60 * 24))} days since last active).`);
      await storage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    // Refresh lastActive timestamp so ongoing usage continuously extends the session
    session.lastActive = now;
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session)).catch(() => {});

    return session.profile;
  } catch (err) {
    console.warn('Failed to read session from storage:', err.message);
    return null;
  }
};

/**
 * Clear stored session on logout
 */
export const clearSession = async () => {
  try {
    await storage.removeItem(SESSION_STORAGE_KEY);
    return true;
  } catch (err) {
    console.warn('Failed to clear session from storage:', err.message);
    return false;
  }
};

/**
 * Touch/heartbeat to refresh last active timestamp
 */
export const touchSession = async () => {
  try {
    const raw = await storage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return;
    const session = JSON.parse(raw);
    if (session) {
      session.lastActive = Date.now();
      await storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch (e) {
    // silent
  }
};
