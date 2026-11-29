import { API_BASE_URL } from '../config';
import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Search, Bell, Menu } from 'lucide-react';
import '../styles/Header.css';

export default function Header({ adminUser, onToggleSidebar }) {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [avatar, setAvatar] = useState(() => localStorage.getItem('adminAvatar') || '');

  const displayName = adminUser?.fullName || adminUser?.full_name || 'Administrator';
  const initials = displayName
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase() || 'AD';

  useEffect(() => {
    const handleAvatarUpdate = () => {
      setAvatar(localStorage.getItem('adminAvatar') || '');
    };
    const handleReadEvent = () => setUnreadCount(0);

    window.addEventListener('adminAvatarUpdated', handleAvatarUpdate);
    window.addEventListener('adminNotificationsRead', handleReadEvent);
    return () => {
      window.removeEventListener('adminAvatarUpdated', handleAvatarUpdate);
      window.removeEventListener('adminNotificationsRead', handleReadEvent);
    };
  }, []);

  const handleBellClick = () => {
    setUnreadCount(0);
    fetch(`${API_BASE_URL}/api/admin/notifications/mark-read`, { method: 'PUT' }).catch(err => {
      console.warn('Could not mark notifications read:', err);
    });
  };

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/admin/notifications`);
        if (res.ok) {
          const data = await res.json();
          const unread = data.filter(n => !n.read).length;
          setUnreadCount(unread);
        }
      } catch (err) {
        console.error('Failed to fetch notification count', err);
      }
    };

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 10000);
    return () => clearInterval(interval);
  }, []);

  const routeTitles = {
    '/': 'Dashboard',
    '/analytics': 'Platform Analytics',
    '/reports': 'Reports Center',
    '/users': 'User Management',
    '/vets': 'Vet Verification',
    '/pharmacy-approval': 'Pharmacy Approval',
    '/health-records': 'Health Records',
    '/disease-analytics': 'Disease Analytics',
    '/medicines': 'Medicine Catalogue',
    '/orders': 'Order Management',
    '/notifications': 'Notifications',
    '/community-forum': 'Community Forum',
    '/community': 'Community Forum',
    '/forum': 'Community Forum',
    '/settings': 'Settings & Configuration'
  };

  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
  let currentTitle = routeTitles[cleanPath];
  if (!currentTitle) {
    for (const [key, val] of Object.entries(routeTitles)) {
      if (key !== '/' && cleanPath.startsWith(key)) {
        currentTitle = val;
        break;
      }
    }
  }
  if (!currentTitle) currentTitle = 'Admin Panel';

  return (
    <header className="main-header">
      
      <div className="header-title-container">
        <button 
          className="header-hamburger-btn" 
          onClick={onToggleSidebar} 
          aria-label="Toggle navigation drawer"
        >
          <Menu size={22} />
        </button>
        <h1 className="header-title-en">{currentTitle}</h1>
      </div>

      <div className="header-actions">
        
        <div className="header-search-container">
          <Search className="search-icon" size={18} />
          <input 
            type="text" 
            placeholder="Search records, users..." 
            className="search-input"
          />
        </div>

        <Link to="/notifications" onClick={handleBellClick} className="header-notification-btn" title="View notifications">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="notification-badge">{unreadCount}</span>
          )}
        </Link>

        <Link to="/settings" className="header-avatar-btn" title="Account settings">
          <div className="header-avatar-circle">
            {avatar ? (
              <img src={avatar} alt={displayName} className="header-avatar-img" />
            ) : (
              initials
            )}
          </div>
          <div className="avatar-online-dot"></div>
        </Link>
      </div>
    </header>
  );
}
