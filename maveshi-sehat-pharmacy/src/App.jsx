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

  // Restore active session on mount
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

  const handleLogout = useCallback((msg = '') => {
    clearPharmacySession();
    setPharmacy(null);
    setShowInactivityWarning(false);
    if (typeof msg === 'string' && msg.length > 0) {
      setSessionMessage(msg);
    }
    setCurrentView('login');
  }, []);

  // Throttle user interaction to avoid frequent writes
  const registerUserActivity = useCallback(() => {
    const now = Date.now();
    if (now - lastThrottleRef.current > 2000) {
      lastThrottleRef.current = now;
      touchPharmacyActivity();
      setShowInactivityWarning(false);
    }
  }, []);

  const handleKeepAlive = useCallback(() => {
    lastThrottleRef.current = Date.now();
    touchPharmacyActivity();
    setShowInactivityWarning(false);
  }, []);

  // Monitor inactivity, tab visibility, and multi-tab synchronization
  useEffect(() => {
    if (!pharmacy || currentView !== 'dashboard') {
      setShowInactivityWarning(false);
      return;
    }

    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, registerUserActivity, { passive: true });
    });

    const intervalId = setInterval(() => {
      const lastActive = getLastPharmacyActivity();
      const elapsed = Date.now() - lastActive;

      if (elapsed >= INACTIVITY_TIMEOUT_MS) {
        handleLogout('You have been logged out due to 3 minutes of inactivity.');
      } else if (elapsed >= INACTIVITY_TIMEOUT_MS - WARNING_BEFORE_MS) {
        const secLeft = Math.max(1, Math.ceil((INACTIVITY_TIMEOUT_MS - elapsed) / 1000));
        setRemainingSeconds(secLeft);
        setShowInactivityWarning(true);
      } else {
        setShowInactivityWarning(false);
      }
    }, 1000);

    const handleStorageChange = (e) => {
      if (e.key === SESSION_KEY && !e.newValue) {
        handleLogout('You have logged out in another tab.');
      } else if (e.key === LAST_ACTIVITY_KEY) {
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
      
      {currentView === 'dashboard' && (
        pharmacy ? (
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
        ) : (
          <Login 
            onLoginSuccess={handleLoginSuccess} 
            onViewChange={setCurrentView} 
            sessionMessage={sessionMessage || 'Please log in to your pharmacy account.'}
          />
        )
      )}
    </div>
  );
}
