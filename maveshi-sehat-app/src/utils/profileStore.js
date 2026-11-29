import { Platform } from 'react-native';
import { saveSession } from './sessionStore';

const BASE_URL = 'https://maveshi-sehat-api.onrender.com';

const DEFAULT_PROFILE = {
  userId: null,
  userName: '',
  fullName: '',
  phone: '',
  email: '',
  location: '',
  role: '',
  specialization: '',
  license: '',
  pvmcNumber: '',
  language: 'English',
  hasChosenLanguage: false,
  enforceAdminLanguage: true,
  notificationsEnabled: true,
  consultationsCount: 0,
  isDarkMode: false
};

let profile = { ...DEFAULT_PROFILE };

let listeners = [];

export const getProfile = () => profile;

export const updateProfile = (newProfile) => {
  profile = { ...profile, ...newProfile };
  listeners.forEach(listener => {
    try {
      listener(profile);
    } catch (e) {
      console.error("Error in profileStore listener:", e);
    }
  });

  // Automatically persist session changes if a user is logged in
  if (profile.userId) {
    saveSession(profile).catch(() => {});
  }
};

export const resetProfile = () => {
  profile = { ...DEFAULT_PROFILE };
  listeners.forEach(listener => {
    try {
      listener(profile);
    } catch (e) {
      console.error("Error in profileStore listener during reset:", e);
    }
  });
};

export const setDarkMode = (isDark) => {
  updateProfile({ isDarkMode: Boolean(isDark) });
};

export const toggleDarkMode = () => {
  updateProfile({ isDarkMode: !profile.isDarkMode });
};

export const setUserLanguage = (lang) => {
  updateProfile({ language: lang, hasChosenLanguage: true });
};

export const subscribeProfile = (listener) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter(l => l !== listener);
  };
};

export const syncSystemLanguage = async () => {
  try {
    const res = await fetch(`${BASE_URL}/api/app/settings`);
    if (res.ok) {
      const data = await res.json();
      if (data) {
        const isEnforced = data.enforceAdminLanguage !== false;
        if (isEnforced) {
          const targetLang = (data.language === 'Urdu') ? 'Urdu' : 'English';
          if (profile.language !== targetLang || profile.enforceAdminLanguage !== true) {
            updateProfile({ language: targetLang, enforceAdminLanguage: true });
          }
        } else {
          const updates = { enforceAdminLanguage: false };
          if (!profile.hasChosenLanguage && data.language) {
            const chosenLang = (data.language === 'Urdu') ? 'Urdu' : 'English';
            if (profile.language !== chosenLang) {
              updates.language = chosenLang;
            }
          }
          if (profile.enforceAdminLanguage !== false || updates.language) {
            updateProfile(updates);
          }
        }
      }
    }
  } catch (e) {
    // network or server offline, maintain current language
  }
};
