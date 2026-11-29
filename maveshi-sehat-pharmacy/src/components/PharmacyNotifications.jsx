import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell, 
  ShoppingBag, 
  AlertTriangle, 
  CreditCard, 
  CheckCircle, 
  X, 
  Trash2, 
  Check 
} from 'lucide-react';

export default function PharmacyNotifications({
  recentOrders = [],
  stockAlertsList = [],
  announcements = [],
  isLocked = false,
  commissionDue = 0,
  onNavigate
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [dismissedIds, setDismissedIds] = useState(() => {
    try {
      const stored = localStorage.getItem('maveshi_pharmacy_dismissed_notifs');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [readIds, setReadIds] = useState(() => {
    try {
      const stored = localStorage.getItem('maveshi_pharmacy_read_notifs');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const dropdownRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Build unified notification items
  const allNotifications = [];

  // 1. Critical Commission Debt / Store Locked Alert
  if (isLocked) {
    const id = 'notif_store_locked';
    if (!dismissedIds.includes(id)) {
      allNotifications.push({
        id,
        type: 'lock',
        title: 'Store & Stock Blocked',
        text: `Platform commission due (Rs. ${(commissionDue || 0).toFixed(0)}) exceeded Rs. 2,000 credit limit. Settle balance to unpause store.`,
        time: 'Immediate',
        actionView: 'settings',
        actionSubTab: 'commissions',
        actionLabel: 'Settle Commission →',
        isRead: readIds.includes(id)
      });
    }
  }

  // 2. Pending Orders Alerts
  if (Array.isArray(recentOrders)) {
    recentOrders.forEach((order) => {
      const orderStatus = String(order?.status || '').toLowerCase();
      if (orderStatus === 'pending') {
        const id = `notif_order_${order.id}`;
        if (!dismissedIds.includes(id)) {
          const itemCount = Array.isArray(order.medicines) ? order.medicines.length : 1;
          const totalAmt = order.totalAmount || order.total_amount || 0;
          allNotifications.push({
            id,
            type: 'order',
            title: `New Order #${order.id}`,
            text: `Customer placed order for ${itemCount} medicine(s) totaling Rs. ${totalAmt}.`,
            time: 'Pending Order',
            actionView: 'orders',
            actionLabel: 'Manage Order →',
            isRead: readIds.includes(id)
          });
        }
      }
    });
  }

  // 3. Low Stock Alerts
  if (Array.isArray(stockAlertsList)) {
    stockAlertsList.forEach((med, idx) => {
      const medId = med?.id || med?.medicine_id || idx;
      const id = `notif_stock_${medId}`;
      if (!dismissedIds.includes(id)) {
        allNotifications.push({
          id,
          type: 'stock',
          title: `Low Stock: ${med.name || 'Medicine'}`,
          text: `Only ${med.stock ?? 0} unit(s) remaining in inventory. Restock soon to prevent order delays.`,
          time: 'Stock Alert',
          actionView: 'stock-alerts',
          actionLabel: 'Update Stock →',
          isRead: readIds.includes(id)
        });
      }
    });
  }

  // 4. Admin Broadcast Announcements
  if (Array.isArray(announcements)) {
    announcements.forEach((ann) => {
      const id = `notif_ann_${ann.id}`;
      if (!dismissedIds.includes(id)) {
        const dateStr = ann.created_at
          ? new Date(ann.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          : 'Notice';
        allNotifications.push({
          id,
          type: 'announcement',
          title: ann.title || 'Platform Announcement',
          text: ann.message_en || ann.message_ur || 'Important update from system administration.',
          time: dateStr,
          isRead: readIds.includes(id)
        });
      }
    });
  }

  const unreadCount = allNotifications.filter(n => !n.isRead).length;

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && allNotifications.length > 0) {
      // Auto-read on open
      const newReadIds = Array.from(new Set([...readIds, ...allNotifications.map(n => n.id)]));
      setReadIds(newReadIds);
      try {
        localStorage.setItem('maveshi_pharmacy_read_notifs', JSON.stringify(newReadIds));
      } catch {}
    }
  };

  const handleMarkAllRead = () => {
    const newReadIds = Array.from(new Set([...readIds, ...allNotifications.map(n => n.id)]));
    setReadIds(newReadIds);
    try {
      localStorage.setItem('maveshi_pharmacy_read_notifs', JSON.stringify(newReadIds));
    } catch {}
  };

  const handleClearAll = () => {
    const newDismissed = Array.from(new Set([...dismissedIds, ...allNotifications.map(n => n.id)]));
    setDismissedIds(newDismissed);
    try {
      localStorage.setItem('maveshi_pharmacy_dismissed_notifs', JSON.stringify(newDismissed));
    } catch {}
  };

  const handleDismissOne = (id) => {
    const newDismissed = Array.from(new Set([...dismissedIds, id]));
    setDismissedIds(newDismissed);
    try {
      localStorage.setItem('maveshi_pharmacy_dismissed_notifs', JSON.stringify(newDismissed));
    } catch {}
  };

  const handleActionClick = (notif) => {
    setIsOpen(false);
    if (typeof onNavigate === 'function' && notif.actionView) {
      onNavigate(notif.actionView, notif.actionSubTab);
    }
  };

  const filteredNotifications = allNotifications.filter(n => {
    if (filter === 'all') return true;
    if (filter === 'orders') return n.type === 'order';
    if (filter === 'stock') return n.type === 'stock';
    if (filter === 'announcements') return n.type === 'announcement' || n.type === 'lock';
    return true;
  });

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button 
        type="button"
        className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-900 flex items-center justify-center cursor-pointer relative hover:bg-slate-50 transition-colors shadow-sm"
        onClick={handleToggle}
        title="Store Notifications"
        aria-label="View notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-extrabold bg-red-500 text-white rounded-full flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div className="absolute top-12 right-0 w-[340px] sm:w-[420px] bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden pharmacy-notification-menu">
          {/* Header */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-extrabold text-slate-900">Store Notifications</h4>
              <span className="px-2 py-0.5 text-[10px] font-extrabold bg-[#e8f5ed] text-[#2e7d32] rounded-full">
                {allNotifications.length}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button 
                  type="button"
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1 text-[11px] font-bold text-[#2e7d32] hover:text-[#1b5e20] cursor-pointer"
                >
                  <Check size={12} />
                  <span>Mark read</span>
                </button>
              )}
              {allNotifications.length > 0 && (
                <button 
                  type="button"
                  onClick={handleClearAll}
                  className="flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 size={12} />
                  <span>Clear all</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Chips */}
          <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-white">
            {[
              { id: 'all', label: 'All' },
              { id: 'orders', label: 'Orders' },
              { id: 'stock', label: 'Stock Alerts' },
              { id: 'announcements', label: 'Announcements' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg cursor-pointer whitespace-nowrap transition-colors ${
                  filter === f.id
                    ? 'bg-[#2e7d32] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
            {filteredNotifications.map((notif) => {
              let icon = <Bell size={16} className="text-[#2e7d32]" />;
              let bg = 'bg-[#e8f5ed]';

              if (notif.type === 'order') {
                icon = <ShoppingBag size={16} className="text-blue-600" />;
                bg = 'bg-blue-50';
              } else if (notif.type === 'stock') {
                icon = <AlertTriangle size={16} className="text-amber-600" />;
                bg = 'bg-amber-50';
              } else if (notif.type === 'lock') {
                icon = <CreditCard size={16} className="text-red-600" />;
                bg = 'bg-red-50';
              }

              return (
                <div 
                  key={notif.id}
                  className={`p-3.5 hover:bg-slate-50 transition-colors flex items-start gap-3 relative ${
                    !notif.isRead ? 'bg-emerald-50/30' : ''
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl ${bg} flex items-center justify-center shrink-0 mt-0.5`}>
                    {icon}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h5 className="text-xs font-bold text-slate-900 truncate">
                        {notif.title}
                      </h5>
                      <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                        {notif.time}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                      {notif.text}
                    </p>

                    {notif.actionLabel && (
                      <button
                        type="button"
                        onClick={() => handleActionClick(notif)}
                        className="mt-2 text-[11px] font-extrabold text-[#2e7d32] hover:text-[#1b5e20] flex items-center gap-1 cursor-pointer"
                      >
                        {notif.actionLabel}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDismissOne(notif.id)}
                    className="text-slate-300 hover:text-slate-500 p-1 cursor-pointer shrink-0"
                    title="Dismiss notification"
                  >
                    <X size={13} />
                  </button>
                </div>
              );
            })}

            {filteredNotifications.length === 0 && (
              <div className="py-10 px-4 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-[#2e7d32] flex items-center justify-center mx-auto mb-3">
                  <CheckCircle size={22} />
                </div>
                <p className="text-xs font-bold text-slate-800">No notifications</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Your store orders and medicine inventory are all up to date.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
