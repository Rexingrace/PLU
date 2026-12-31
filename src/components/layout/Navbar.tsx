import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  Mail,
  Wifi,
  WifiOff,
  RefreshCw,
  LogOut,
  ChevronDown,
  User as UserIcon,
  Shield,
  Menu,
  X,
  Globe2,
  Camera,
} from 'lucide-react';
import { PluLogo } from '../common/PluLogo';
import { ProfilePictureUploadModal } from '../modals/ProfilePictureUploadModal';
import { useAuth } from '../../context/AuthContext';
import { useCommunication } from '../../context/CommunicationContext';
import { useApp } from '../../context/AppContext';
import { Role } from '../../types';

interface NavbarProps {
  onToggleSidebar?: () => void;
  onOpenSearch: () => void;
  onNavigate: (view: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  onOpenSearch,
  onNavigate,
}) => {
  const { user, logout, switchRole, availableRoles } = useAuth();
  const {
    unreadNotificationCount,
    unreadMessageCount,
    isNotificationPanelOpen,
    setIsNotificationPanelOpen,
    setIsMessagesModalOpen,
  } = useCommunication();
  const { isOnline, setIsOnline, offlineQueue, syncOfflineQueue } = useApp();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const profileRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) {
        setIsRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    await syncOfflineQueue();
    setIsSyncing(false);
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';
  const canSwitchRole =
    import.meta.env.DEV &&
    import.meta.env.VITE_AUTH_MODE !== 'api' &&
    user?.username === 'administrator';

  const handleLogout = async () => {
    setLogoutError('');
    const result = await logout();
    if (!result.success) {
      setLogoutError(result.error || 'Unable to sign out.');
      return;
    }
    setIsProfileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-950 text-white shadow-xs">
      <div className="flex items-center justify-between px-4 lg:px-6 h-15">
        {/* Left: Mobile toggle + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
            className="p-1.5 -ml-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition lg:hidden cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer select-none group"
          >
            <PluLogo size={36} />
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold tracking-tight text-white group-hover:text-amber-400 transition">
                PLU-PPRMS
              </span>
              <span className="hidden sm:inline text-[11px] text-slate-400 font-normal">
                Ground Cadre Management
              </span>
            </div>
          </div>
        </div>

        {/* Center: Global Search Trigger */}
        <div className="flex-1 max-w-md mx-6 hidden md:block">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full flex items-center justify-between px-3.5 py-1.5 text-xs bg-slate-900 text-slate-300 rounded-lg border border-slate-800 hover:border-slate-700 hover:text-white transition group focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400 transition" />
              <span>Search members, districts, programmes...</span>
            </div>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 text-slate-400 rounded border border-slate-700">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Controls: Online status, Mail, Bell, Role, Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mobile search button */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition md:hidden cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Public Website Gateway */}
          <button
            type="button"
            onClick={() => onNavigate('public')}
            title="View Public PLU Website (Sections 1 & 3)"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-full hover:border-amber-400 hover:text-white transition cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Public Site</span>
          </button>

          {/* Connection Status Indicator */}
          <div className="flex items-center">
            {isOnline ? (
              <button
                type="button"
                onClick={() => setIsOnline(false)}
                title="Simulation: Toggle Offline Mode"
                className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-emerald-400 bg-slate-900 border border-slate-800 rounded-full hover:bg-slate-850 transition cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="hidden sm:inline">LIVE</span>
                <Wifi className="w-3 h-3 text-emerald-400" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsOnline(true)}
                  title="Click to reconnect"
                  className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-amber-400 bg-slate-900 border border-amber-800/80 rounded-full hover:bg-slate-850 transition cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span>OFFLINE</span>
                  <WifiOff className="w-3 h-3 text-amber-400" />
                </button>

                {offlineQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleManualSync}
                    disabled={isSyncing}
                    className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full shadow-xs transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>Sync ({offlineQueue.length})</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Notifications Bell */}
          <button
            type="button"
            onClick={() => setIsNotificationPanelOpen(!isNotificationPanelOpen)}
            aria-label={`Notifications (${unreadNotificationCount} unread)`}
            className="relative p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-3.5 h-3.5 px-0.5 text-[9px] font-bold text-white bg-red-600 rounded-full">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {/* Messages Mail */}
          <button
            type="button"
            onClick={() => setIsMessagesModalOpen(true)}
            aria-label={`Messages (${unreadMessageCount} unread)`}
            className="relative p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            {unreadMessageCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-3.5 h-3.5 px-0.5 text-[9px] font-bold text-slate-950 bg-amber-400 rounded-full">
                {unreadMessageCount}
              </span>
            )}
          </button>

          {/* Role Switcher Pill */}
          {canSwitchRole && (
            <div className="relative hidden xl:block" ref={roleRef}>
              <button
                type="button"
                onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-slate-900 hover:bg-slate-850 text-slate-300 rounded-lg border border-slate-800 transition cursor-pointer"
              >
                <Shield className="w-3 h-3 text-amber-400" />
                <span>{user?.role}</span>
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </button>

              {isRoleMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-xl py-1 z-50 text-xs">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-800">
                    Switch Role Profile
                  </div>
                  {availableRoles.map((r: Role) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        switchRole(r);
                        setIsRoleMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 transition flex items-center justify-between cursor-pointer ${
                        user?.role === r
                          ? 'bg-slate-800 text-amber-400 font-bold'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                      }`}
                    >
                      <span>{r}</span>
                      {user?.role === r && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* User Profile Avatar Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-900 transition cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-amber-400 font-bold text-xs flex items-center justify-center overflow-hidden">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user?.name || 'Profile'} className="w-full h-full object-cover" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:block" />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-60 bg-slate-900 border border-slate-800 rounded-xl shadow-xl py-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-1">
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center gap-3">
                  <div
                    onClick={() => {
                      setIsPhotoModalOpen(true);
                      setIsProfileMenuOpen(false);
                    }}
                    className="relative w-10 h-10 rounded-full bg-slate-800 border-2 border-amber-400/60 overflow-hidden shrink-0 cursor-pointer group"
                    title="Click to change profile picture"
                  >
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-[#17365D] text-[#FFED03] font-bold text-xs flex items-center justify-center">
                        {initials}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                      <Camera className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="overflow-hidden flex-1">
                    <span className="font-bold text-white block truncate">{user?.name}</span>
                    <span className="text-[11px] text-slate-400 block truncate">{user?.email}</span>
                    <span className="text-[10px] font-mono text-amber-400 block mt-0.5 truncate">
                      {user?.role} &bull; {user?.district || 'National HQ'}
                    </span>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPhotoModalOpen(true);
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-slate-300 hover:bg-slate-800 hover:text-white transition flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-400" />
                    <span>Upload Profile Picture</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('settings');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-slate-300 hover:bg-slate-800 hover:text-white transition flex items-center gap-2 cursor-pointer"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>Account Settings</span>
                  </button>
                </div>

                <div className="border-t border-slate-800 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="w-full text-left px-3.5 py-2 text-red-400 hover:bg-slate-800 transition flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-red-400" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {logoutError && (
        <div role="alert" className="px-4 py-2 bg-red-950 text-red-200 text-xs">
          {logoutError}
        </div>
      )}

      {/* Profile Picture Upload Modal */}
      <ProfilePictureUploadModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
      />

      {/* 🇺🇬 Subtle Uganda Identity Line beneath header: yellow • red • yellow */}
      <div className="h-[2px] w-full flex">
        <div className="flex-1 bg-amber-400" />
        <div className="flex-1 bg-slate-950" />
        <div className="flex-1 bg-amber-400" />
      </div>
    </header>
  );
};
