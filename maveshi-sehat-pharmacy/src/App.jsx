import React, { useState, useEffect, useCallback, useRef } from 'react';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import InactivityModal from './components/InactivityModal';
import {
  savePharmacySession,
  getPharmacySession,
  clearPharmacySession,
  touchPharmacyActivity,
  getLastPharmacyActivity,
  INACTIVITY_TIMEOUT_MS,
  WARNING_BEFORE_MS,
  SESSION_KEY,
  LAST_ACTIVITY_KEY
} from './utils/sessionManager';
import './styles/App.css';

export default function App() {
  const [currentView, setCurrentView] = useState('login'); 
  const [pharmacy, setPharmacy] = useState(null);
  const [sessionMessage, setSessionMessage] = useState('');
  const [showInactivityWarning, setShowInactivityWarning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(30);

  const lastThrottleRef = useRef(Date.now());

  // 1. Check existing session on application initial load
  useEffect(() => {
    const sessionResult = getPharmacySession();
    if (sessionResult.expired) {
      setSessionMessage('Your previous session expired due to 3 minutes of inactivity. Please log in again.');
      setCurrentView('login');
    } else if (sessionResult.pharmacy) {
      setPharmacy(sessionResult.pharmacy);
      setCurrentView('dashboard');
    }
  }, []);

  // 2. Perform Logout
  const handleLogout = useCallback((msg = '') => {
    clearPharmacySession();
    setPharmacy(null);
    setShowInactivityWarning(false);
    if (typeof msg === 'string' && msg.length > 0) {
      setSessionMessage(msg);
    }
    setCurrentView('login');
  }, []);

  // 3. User activity handler with throttle (2 seconds)
  const registerUserActivity = useCallback(() => {
    const now = Date.now();
    if (now - lastThrottleRef.current > 2000) {
      lastThrottleRef.current = now;
      touchPharmacyActivity();
      setShowInactivityWarning(false);
    }
  }, []);

  // 4. "Stay Logged In" manual refresh action
  const handleKeepAlive = useCallback(() => {
    lastThrottleRef.current = Date.now();
    touchPharmacyActivity();
    setShowInactivityWarning(false);
  }, []);

  // 5. Inactivity heartbeat & multi-tab synchronization while user is logged in
  useEffect(() => {
    if (!pharmacy || currentView !== 'dashboard') {
      setShowInactivityWarning(false);
      return;
    }

    // Bind interaction event listeners to detect user activity
    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, registerUserActivity, { passive: true });
    });

    // Check inactivity status every 1 second
    const intervalId = setInterval(() => {
      const lastActive = getLastPharmacyActivity();
      const now = Date.now();
      const elapsed = now - lastActive;

      if (elapsed >= INACTIVITY_TIMEOUT_MS) {
        // Inactivity threshold reached (3 minutes) -> Auto Logout
        handleLogout('You have been logged out due to 3 minutes of inactivity.');
      } else if (elapsed >= INACTIVITY_TIMEOUT_MS - WARNING_BEFORE_MS) {
        // Warning threshold reached (2.5 minutes) -> Show warning dialog
        const secLeft = Math.max(1, Math.ceil((INACTIVITY_TIMEOUT_MS - elapsed) / 1000));
        setRemainingSeconds(secLeft);
        setShowInactivityWarning(true);
      } else {
        setShowInactivityWarning(false);
      }
    }, 1000);

    // Sync across browser tabs and handle background tab resumes
    const handleStorageChange = (e) => {
      if (e.key === SESSION_KEY && !e.newValue) {
        // Session cleared in another tab
        handleLogout('You have logged out in another tab.');
      } else if (e.key === LAST_ACTIVITY_KEY) {
        // Active in another tab, clear warning in this tab
        setShowInactivityWarning(false);
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const lastActive = getLastPharmacyActivity();
        const elapsed = Date.now() - lastActive;
        if (elapsed >= INACTIVITY_TIMEOUT_MS) {
          handleLogout('You have been logged out due to 3 minutes of inactivity.');
        } else {
          registerUserActivity();
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, registerUserActivity);
      });
      clearInterval(intervalId);
      window.removeEventListener('storage', handleStorageChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pharmacy, currentView, registerUserActivity, handleLogout]);

  // 6. Login Success Handler
  const handleLoginSuccess = (pharmacyData) => {
    savePharmacySession(pharmacyData);
    setPharmacy(pharmacyData);
    setSessionMessage('');
    setShowInactivityWarning(false);
    setCurrentView('dashboard');
  };

  return (
    <div className="pharmacy-app-container">
      {currentView === 'login' && (
        <Login 
          onLoginSuccess={handleLoginSuccess} 
          onViewChange={setCurrentView} 
          sessionMessage={sessionMessage}
        />
      )}
      
      {currentView === 'register' && (
        <Register 
          onViewChange={setCurrentView} 
        />
      )}
      
      {currentView === 'dashboard' && pharmacy && (
        <>
          <Dashboard 
            pharmacy={pharmacy} 
            onLogout={() => handleLogout()} 
          />
          {showInactivityWarning && (
            <InactivityModal
              remainingSeconds={remainingSeconds}
              onKeepAlive={handleKeepAlive}
              onLogout={() => handleLogout('You logged out of your session.')}
            />
          )}
        </>
      )}
    </div>
  );
}
