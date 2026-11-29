/**
 * Session and Inactivity Manager for Maveshi Sehat Pharmacy Portal
 * Automatically terminates user session after 2 to 3 minutes of inactivity.
 */

export const SESSION_KEY = 'maveshi_sehat_pharmacy_session';
export const LAST_ACTIVITY_KEY = 'maveshi_pharmacy_last_activity';

// Inactivity threshold: 2.5 minutes (150,000 ms), within the requested 2 to 3 minutes window
export const INACTIVITY_TIMEOUT_MS = 2.5 * 60 * 1000;

// Warning dialog appears 30 seconds prior to automatic logout (at 2 minutes of inactivity)
export const WARNING_BEFORE_MS = 30 * 1000;

/**
 * Save authenticated pharmacy user to localStorage with activity timestamps
 * @param {Object} pharmacyData 
 */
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
    console.warn('Failed to save pharmacy session to localStorage:', e);
  }
};

/**
 * Retrieve active pharmacy session from localStorage.
 * If expired (> 2.5 minutes since last active), clears session and returns { pharmacy: null, expired: true }
 * @returns {{ pharmacy: Object|null, expired: boolean }}
 */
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

    const now = Date.now();
    const elapsed = now - lastActive;

    // Check inactivity expiry
    if (elapsed > INACTIVITY_TIMEOUT_MS) {
      clearPharmacySession();
      return { pharmacy: null, expired: true, elapsedMs: elapsed };
    }

    // Refresh last active timestamp
    touchPharmacyActivity();
    return { pharmacy, expired: false };
  } catch (e) {
    console.warn('Error reading pharmacy session:', e);
    clearPharmacySession();
    return { pharmacy: null, expired: false };
  }
};

/**
 * Update pharmacy profile in stored session (e.g. from Settings)
 * @param {Object} updates 
 */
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
      const updated = { ...parsed, ...updates };
      savePharmacySession(updated);
    }
    touchPharmacyActivity();
  } catch (e) {
    console.warn('Failed to update pharmacy session:', e);
  }
};

/**
 * Update the last active timestamp in localStorage
 */
export const touchPharmacyActivity = () => {
  try {
    const now = Date.now();
    localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    
    // Also update session JSON if present
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        parsed.lastActive = now;
        localStorage.setItem(SESSION_KEY, JSON.stringify(parsed));
      }
    }
  } catch (e) {
    // silent
  }
};

/**
 * Get current last active timestamp
 * @returns {number}
 */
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

/**
 * Clear pharmacy session from localStorage
 */
export const clearPharmacySession = () => {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch (e) {
    console.warn('Failed to clear pharmacy session:', e);
  }
};
