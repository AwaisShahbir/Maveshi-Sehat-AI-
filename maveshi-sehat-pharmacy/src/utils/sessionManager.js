export const SESSION_KEY = 'maveshi_sehat_pharmacy_session';
export const LAST_ACTIVITY_KEY = 'maveshi_pharmacy_last_activity';

// 3-minute inactivity logout threshold and 30s warning window
export const INACTIVITY_TIMEOUT_MS = 3 * 60 * 1000;
export const WARNING_BEFORE_MS = 30 * 1000;

export const savePharmacySession = (pharmacyData) => {
  if (!pharmacyData) return;
  const now = Date.now();
  const payload = {
    pharmacy: pharmacyData,
    lastActive: now,
    savedAt: now
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
  } catch (e) {
    console.warn('Failed to save pharmacy session:', e);
  }
};

export const getPharmacySession = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return { pharmacy: null, expired: false };

    const parsed = JSON.parse(raw);
    const pharmacy = parsed.pharmacy || parsed;
    if (!pharmacy || !pharmacy.id) {
      clearPharmacySession();
      return { pharmacy: null, expired: false };
    }

    const savedLastActive = parsed.lastActive || parsed.savedAt || 0;
    const globalLastActive = Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || 0;
    const lastActive = Math.max(savedLastActive, globalLastActive, 0);

    // Inactivity expiry check
    if (Date.now() - lastActive > INACTIVITY_TIMEOUT_MS) {
      clearPharmacySession();
      return { pharmacy: null, expired: true };
    }

    touchPharmacyActivity();
    return { pharmacy, expired: false };
  } catch (e) {
    clearPharmacySession();
    return { pharmacy: null, expired: false };
  }
};

export const updatePharmacySessionProfile = (updates) => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed.pharmacy) {
      parsed.pharmacy = { ...parsed.pharmacy, ...updates };
      parsed.lastActive = Date.now();
      localStorage.setItem(SESSION_KEY, JSON.stringify(parsed));
    } else {
      savePharmacySession({ ...parsed, ...updates });
    }
    touchPharmacyActivity();
  } catch (e) {
    console.warn('Failed to update pharmacy session:', e);
  }
};

export const touchPharmacyActivity = () => {
  try {
    const now = Date.now();
    localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        parsed.lastActive = now;
        localStorage.setItem(SESSION_KEY, JSON.stringify(parsed));
      }
    }
  } catch (e) {}
};

export const getLastPharmacyActivity = () => {
  try {
    const val = localStorage.getItem(LAST_ACTIVITY_KEY);
    if (val) return Number(val);
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.lastActive || parsed.savedAt || Date.now();
    }
  } catch (e) {}
  return Date.now();
};

export const clearPharmacySession = () => {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch (e) {
    console.warn('Failed to clear pharmacy session:', e);
  }
};
