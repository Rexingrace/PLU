import React, { useState, useRef } from 'react';
import {
  Settings,
  User,
  Shield,
  Bell,
  Database,
  Download,
  RotateCcw,
  CheckCircle2,
  Save,
  Server,
  Camera,
  Upload,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ProfilePictureUploadModal } from '../components/modals/ProfilePictureUploadModal';

export const SettingsView: React.FC = () => {
  const { exportMembersCSV, exportDatabaseJSON, resetDemoData } = useApp();
  const { user, updateUserProfile, uploadProfilePicture, removeProfilePicture } = useAuth();

  const [activeTab, setActiveTab] = useState<'profile' | 'verification' | 'security' | 'data'>('profile');
  const [savedToast, setSavedToast] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);

  // Form states
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '+256 700 112 233');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';

  // Verification Settings
  const [expiryWarningDays, setExpiryWarningDays] = useState(90);
  const [autoVerifyNIRA, setAutoVerifyNIRA] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name,
      email,
      phone,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleQuickFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target?.result as string;
        await uploadProfilePicture(dataUrl);
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 2500);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResetData = async () => {
    if (confirm('Are you sure you want to reset all PPRMS data to demo baseline?')) {
      try {
        await resetDemoData();
        alert('System reset successfully.');
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Unable to reset demo data.');
      }
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="flex items-center justify-between bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-400" />
            <span>PPRMS System Configuration & Cadre Settings</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Personal profile, verification engine parameters, and administrative database tools.
          </p>
        </div>

        {savedToast && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950 text-emerald-300 border border-emerald-800 rounded-xl text-xs font-bold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Saved Successfully</span>
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 text-xs font-semibold">
        {[
          { key: 'profile', label: 'Cadre Profile', icon: User },
          { key: 'verification', label: 'Verification Rules (Item 19)', icon: Server },
          { key: 'security', label: 'Security & Auth', icon: Shield },
          { key: 'data', label: 'Data Management (Item 71)', icon: Database },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as any)}
              className={`py-3 px-4 border-b-2 transition flex items-center gap-1.5 ${
                activeTab === t.key
                  ? 'border-amber-400 text-amber-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSave} className="p-6 bg-slate-900 rounded-2xl border border-slate-800 space-y-5 text-xs animate-in fade-in">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">Cadre Profile Information</h3>
            <span className="text-slate-400 font-mono text-[11px]">User ID: {user?.id}</span>
          </div>

          {/* Profile Picture Upload Banner */}
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
            <div className="relative group shrink-0">
              <div className="w-20 h-20 rounded-full border-2 border-amber-400 overflow-hidden bg-slate-900 flex items-center justify-center shadow-md">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user?.name || 'Profile'} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-[#17365D] text-[#FFED03] font-black text-xl flex items-center justify-center">
                    {initials}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(true)}
                className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white cursor-pointer"
                title="Change Photo"
              >
                <Camera className="w-5 h-5 text-amber-400" />
              </button>
            </div>

            <div className="space-y-1.5 text-center sm:text-left flex-1">
              <h4 className="font-bold text-sm text-white flex items-center justify-center sm:justify-start gap-2">
                <span>Official Identity Photograph</span>
                {user?.avatarUrl && (
                  <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
                    Active
                  </span>
                )}
              </h4>
              <p className="text-slate-400 text-xs">
                Upload your cadre photograph or choose from official PLU identity crests.
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload / Change Photo</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-400" />
                  <span>Direct File Pick</span>
                </button>

                {user?.avatarUrl && (
                  <button
                    type="button"
                    onClick={removeProfilePicture}
                    className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-800/60 font-semibold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Photo</span>
                  </button>
                )}
              </div>
            </div>

            {/* Hidden Direct File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleQuickFileUpload}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 font-bold mb-1">Full Legal Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Telephone Contact</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Active Role</label>
              <input
                type="text"
                disabled
                value={user?.role || 'Super Admin'}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-amber-400 font-bold opacity-80"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-800">
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md transition"
            >
              <Save className="w-4 h-4" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      )}

      {/* Verification Rules Tab (Item 19) */}
      {activeTab === 'verification' && (
        <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 space-y-4 text-xs animate-in fade-in">
          <h3 className="font-bold text-sm text-white">Rule Engine Configuration</h3>
          <p className="text-slate-400">
            Automated checklist rules evaluated during member onboarding and verification.
          </p>

          <div className="space-y-3">
            {[
              { rule: 'Rule 1: Full Legal Name Required', desc: 'Enforces complete name without pseudonyms.' },
              { rule: 'Rule 2: Valid Date of Birth Required', desc: 'Ensures applicant meets adult cadre eligibility.' },
              { rule: 'Rule 3: Credential Number Required', desc: 'Mandatory identification document on file.' },
              { rule: 'Rule 4: Credential Format Conformance', desc: 'Checks 14-char NIRA NIN, passport, or voter card syntax.' },
              { rule: 'Rule 5: Expiration Alert Threshold', desc: 'Generates alerts when credential approaches expiry.' },
              { rule: 'Rule 6: Single Active Cadre Membership', desc: 'Detects duplicate NIN or credential assignments.' },
            ].map((r, i) => (
              <div key={i} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">{r.rule}</span>
                  <span className="text-[11px] text-slate-400">{r.desc}</span>
                </div>
                <span className="px-2 py-0.5 rounded font-black text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800">
                  ENFORCED
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <label className="block text-slate-400 font-bold mb-1">
              Expiry Warning Threshold: {expiryWarningDays} Days
            </label>
            <input
              type="range"
              min={7}
              max={180}
              step={7}
              value={expiryWarningDays}
              onChange={(e) => setExpiryWarningDays(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 space-y-4 text-xs animate-in fade-in">
          <h3 className="font-bold text-sm text-white">Security & Access Control</h3>

          <div className="space-y-3">
            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
              <span className="font-bold text-white block">Authentication status</span>
              <p className="text-slate-400 mt-1">
                Local development accounts are available only in development builds. A production authentication
                service has not been configured.
              </p>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
              <span className="font-bold text-white block">Development session storage</span>
              <p className="text-slate-400 mt-0.5">
                The browser stores a local development account identifier for session restoration. This is not
                encrypted storage and does not provide production session security.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Data Management Tab (Item 71) */}
      {activeTab === 'data' && (
        <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 space-y-4 text-xs animate-in fade-in">
          <h3 className="font-bold text-sm text-white">Database Management & Exports</h3>
          <p className="text-slate-400">
            Export persistent records or reset system to clean demo baseline.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <button
              type="button"
              onClick={exportMembersCSV}
              className="p-4 bg-slate-950 hover:bg-slate-850 rounded-xl border border-slate-800 text-left transition space-y-1 cursor-pointer"
            >
              <Download className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-white block">Export Members CSV</span>
              <span className="text-[11px] text-slate-500">Download tabular spreadsheet of all registered cadres.</span>
            </button>

            <button
              type="button"
              onClick={exportDatabaseJSON}
              className="p-4 bg-slate-950 hover:bg-slate-850 rounded-xl border border-slate-800 text-left transition space-y-1 cursor-pointer"
            >
              <Database className="w-5 h-5 text-blue-400" />
              <span className="font-bold text-white block">Full Database JSON</span>
              <span className="text-[11px] text-slate-500">Export members, audit logs, and cryptographic blocks.</span>
            </button>

            <button
              type="button"
              onClick={handleResetData}
              className="p-4 bg-red-950/40 hover:bg-red-950/70 rounded-xl border border-red-900 text-left transition space-y-1 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5 text-red-400" />
              <span className="font-bold text-red-300 block">Reset Demo Baseline</span>
              <span className="text-[11px] text-red-400/80">Re-initialize mock Ugandan cadre data and clear queues.</span>
            </button>
          </div>
        </div>
      )}

      {/* Profile Picture Upload Modal */}
      <ProfilePictureUploadModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
      />
    </div>
  );
};
