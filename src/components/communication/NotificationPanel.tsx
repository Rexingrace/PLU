import React, { useRef, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Trash2,
  X,
  Mail,
  UserCheck,
  AlertTriangle,
  ShieldAlert,
  Server,
  ChevronRight,
  CheckCircle,
} from 'lucide-react';
import { useCommunication } from '../../context/CommunicationContext';
import { Notification } from '../../types';

interface NotificationPanelProps {
  onNavigateToApplication?: (appId: string) => void;
}

export const NotificationPanel: React.FC<NotificationPanelProps> = ({
  onNavigateToApplication,
}) => {
  const {
    notifications,
    unreadNotificationCount,
    isNotificationPanelOpen,
    setIsNotificationPanelOpen,
    markNotificationRead,
    markNotificationUnread,
    markAllNotificationsRead,
    clearReadNotifications,
    openMessageFromNotification,
    activeFilter,
    setActiveFilter,
  } = useCommunication();

  const panelRef = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape key (Item 47)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isNotificationPanelOpen) {
        setIsNotificationPanelOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsNotificationPanelOpen(false);
      }
    };

    if (isNotificationPanelOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isNotificationPanelOpen, setIsNotificationPanelOpen]);

  if (!isNotificationPanelOpen) return null;

  // Filtered notifications
  const filteredNotifications = notifications.filter((n) => {
    if (activeFilter === 'unread') return !n.read;
    if (activeFilter === 'high') return n.priority === 'high';
    return true;
  });

  const getIconForType = (type: Notification['type']) => {
    switch (type) {
      case 'membership':
        return <UserCheck className="w-4 h-4 text-emerald-400" />;
      case 'credential':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'workflow':
        return <ShieldAlert className="w-4 h-4 text-red-400" />;
      case 'system':
        return <Server className="w-4 h-4 text-blue-400" />;
      case 'message':
        return <Mail className="w-4 h-4 text-purple-400" />;
      default:
        return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  const handleNotificationClick = (notif: Notification) => {
    // If notification has related message, execute synchronized navigation (Item 48)
    if (notif.relatedMessageId) {
      openMessageFromNotification(notif.id, notif.relatedMessageId);
      return;
    }

    // Mark as read
    markNotificationRead(notif.id);

    // If related to application, navigate
    if (notif.applicationId && onNavigateToApplication) {
      setIsNotificationPanelOpen(false);
      onNavigateToApplication(notif.applicationId);
    }
  };

  return (
    <div
      ref={panelRef}
      className="fixed sm:absolute top-16 right-2 sm:right-6 w-[calc(100vw-1rem)] sm:w-96 max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in slide-in-from-top-3"
      role="dialog"
      aria-label="Notifications panel"
    >
      {/* Header */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-sm text-white">Notifications</h3>
          {unreadNotificationCount > 0 && (
            <span className="px-2 py-0.5 text-xs font-black bg-red-600 text-white rounded-full">
              {unreadNotificationCount}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsNotificationPanelOpen(false)}
          aria-label="Close notifications panel"
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-2.5 py-1 rounded-lg font-medium transition ${
              activeFilter === 'all'
                ? 'bg-blue-900 text-amber-300 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('unread')}
            className={`px-2.5 py-1 rounded-lg font-medium transition ${
              activeFilter === 'unread'
                ? 'bg-blue-900 text-amber-300 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Unread ({unreadNotificationCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('high')}
            className={`px-2.5 py-1 rounded-lg font-medium transition ${
              activeFilter === 'high'
                ? 'bg-blue-900 text-amber-300 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Urgent
          </button>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2">
          {unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              title="Mark all notifications as read"
              className="p-1 text-slate-400 hover:text-emerald-400 rounded hover:bg-slate-800 transition"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={clearReadNotifications}
            title="Clear all read notifications"
            className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80">
        {filteredNotifications.length === 0 ? (
          <div className="py-12 text-center text-slate-400 px-4">
            <CheckCircle className="w-8 h-8 mx-auto text-emerald-500/50 mb-2" />
            <p className="text-xs font-semibold">No notifications in this view</p>
            <p className="text-[11px] text-slate-500 mt-0.5">All directives and updates are clear.</p>
          </div>
        ) : (
          filteredNotifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => handleNotificationClick(notif)}
              className={`p-3.5 flex items-start gap-3 transition cursor-pointer select-none group ${
                notif.read ? 'bg-slate-900/60 hover:bg-slate-800/60' : 'bg-slate-800/80 hover:bg-slate-800'
              }`}
            >
              {/* Type Icon */}
              <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-700/60 shrink-0 mt-0.5">
                {getIconForType(notif.type)}
              </div>

              {/* Body */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider truncate">
                    {notif.actor}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {notif.priority === 'high' && (
                      <span className="px-1.5 py-0.2 text-[9px] font-black bg-red-950 text-red-400 border border-red-800 rounded">
                        URGENT
                      </span>
                    )}
                    <span className="text-[10px] text-slate-500">{notif.createdAt}</span>
                  </div>
                </div>

                <h4
                  className={`text-xs font-bold leading-snug line-clamp-1 ${
                    notif.read ? 'text-slate-300' : 'text-white'
                  }`}
                >
                  {notif.title}
                </h4>

                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {notif.body}
                </p>

                {notif.relatedMessageId && (
                  <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">
                    <span>Open in Messages Center</span>
                    <ChevronRight className="w-3 h-3 transition group-hover:translate-x-0.5" />
                  </div>
                )}
              </div>

              {/* Read / Unread toggle toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (notif.read) {
                    markNotificationUnread(notif.id);
                  } else {
                    markNotificationRead(notif.id);
                  }
                }}
                title={notif.read ? 'Mark as unread' : 'Mark as read'}
                className="p-1 rounded text-slate-500 hover:text-amber-400 transition shrink-0"
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full border ${
                    notif.read ? 'border-slate-600 bg-transparent' : 'border-amber-400 bg-amber-400'
                  }`}
                />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-2.5 bg-slate-950 border-t border-slate-800 text-center">
        <span className="text-[11px] text-slate-400">
          Synchronized with PLU Realtime Event Bus
        </span>
      </div>
    </div>
  );
};
