import React from 'react';
import { Clock, ShieldAlert, LogOut, CheckCircle2 } from 'lucide-react';
import '../styles/InactivityModal.css';

export default function InactivityModal({ remainingSeconds, onKeepAlive, onLogout }) {
  return (
    <div className="inactivity-modal-overlay" role="dialog" aria-modal="true">
      <div className="inactivity-modal-card">
        <div className="inactivity-modal-icon-badge">
          <Clock size={32} className="inactivity-clock-icon" />
        </div>

        <h3 className="inactivity-modal-title">Session Expiring Soon</h3>
        
        <p className="inactivity-modal-desc">
          You have been inactive. For your pharmacy account&apos;s security, you will be automatically logged out after 3 minutes in:
        </p>

        <div className="inactivity-countdown-box">
          <span className="inactivity-countdown-number">{remainingSeconds}</span>
          <span className="inactivity-countdown-label">seconds</span>
        </div>

        <p className="inactivity-modal-subhint">
          Moving your mouse, tapping, or clicking &quot;Stay Logged In&quot; will keep your session active.
        </p>

        <div className="inactivity-modal-actions">
          <button 
            type="button" 
            className="inactivity-btn-keepalive"
            onClick={onKeepAlive}
          >
            <CheckCircle2 size={18} />
            <span>Stay Logged In</span>
          </button>
          
          <button 
            type="button" 
            className="inactivity-btn-logout"
            onClick={onLogout}
          >
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
