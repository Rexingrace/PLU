import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Shield,
  Sparkles,
  User,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCommunication } from '../../context/CommunicationContext';

interface ProfilePictureUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Preset Patriotic Cadre Avatars (Data URIs for instant 1-click official identity avatars)
const PRESET_AVATARS = [
  {
    id: 'preset-gold-crests',
    label: 'Gold Cadre Crest',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%2317365D" stroke="%23F6C744" stroke-width="4"/><circle cx="50" cy="38" r="18" fill="%23FFED03"/><path d="M22 82c0-16 12-26 28-26s28 10 28 26" fill="%23F6C744"/><polygon points="50,15 54,27 67,27 57,35 60,47 50,40 40,47 43,35 33,27 46,27" fill="%23C62828"/></svg>',
  },
  {
    id: 'preset-secretariat',
    label: 'Secretariat Executive',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%231F4E79" stroke="%23FFED03" stroke-width="4"/><circle cx="50" cy="40" r="16" fill="%23FFFFFF"/><path d="M26 80c0-14 11-22 24-22s24 8 24 22" fill="%23F6C744"/><circle cx="50" cy="50" r="10" fill="%23C62828"/></svg>',
  },
  {
    id: 'preset-field-mobilizer',
    label: 'Field Mobilizer Badge',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%230F172A" stroke="%23218739" stroke-width="4"/><circle cx="50" cy="38" r="16" fill="%23218739"/><path d="M24 82c0-15 12-24 26-24s26 9 26 24" fill="%23FFED03"/><rect x="42" y="18" width="16" height="6" rx="3" fill="%23C62828"/></svg>',
  },
  {
    id: 'preset-national-patriot',
    label: 'Uganda Patriotic Crest',
    url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%23111111" stroke="%23F6C744" stroke-width="4"/><circle cx="50" cy="38" r="16" fill="%23F6C744"/><path d="M22 84c0-16 12-25 28-25s28 9 28 25" fill="%23C62828"/><rect x="44" y="14" width="12" height="4" fill="%23FFED03"/></svg>',
  },
];

export const ProfilePictureUploadModal: React.FC<ProfilePictureUploadModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user, uploadProfilePicture, removeProfilePicture } = useAuth();
  const { addNotification } = useCommunication();

  const [previewUrl, setPreviewUrl] = useState<string>(user?.avatarUrl || '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';

  // Process and optimize image file to base64 Data URL
  const handleFileProcess = (file: File) => {
    setErrorMsg(null);

    // Validate type
    if (!file.type.match(/^image\/(jpeg|jpg|png|webp|gif)$/i)) {
      setErrorMsg('Please upload a standard image file (JPEG, PNG, or WebP).');
      return;
    }

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size exceeds 5MB. Please choose a smaller image.');
      return;
    }

    setIsProcessing(true);
    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;

      // Optimize image via canvas to reasonable avatar dimensions (e.g. 320x320)
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = Math.min(img.width, img.height);
        canvas.width = 320;
        canvas.height = 320;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Center square crop
          const offsetX = (img.width - size) / 2;
          const offsetY = (img.height - size) / 2;
          ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, 320, 320);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
          setPreviewUrl(compressedDataUrl);
        } else {
          setPreviewUrl(result);
        }
        setIsProcessing(false);
      };
      img.onerror = () => {
        setPreviewUrl(result);
        setIsProcessing(false);
      };
      img.src = result;
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read image file.');
      setIsProcessing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleSave = async () => {
    if (!previewUrl) return;
    setIsProcessing(true);
    await uploadProfilePicture(previewUrl);
    setIsProcessing(false);
    setSaveSuccess(true);

    addNotification({
      type: 'system',
      title: 'Profile Picture Updated',
      body: 'Your cadre profile photo has been synchronized across your session.',
      priority: 'normal',
      actor: 'User Profile Engine',
    });

    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 900);
  };

  const handleRemove = () => {
    removeProfilePicture();
    setPreviewUrl('');
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSelectPreset = (url: string) => {
    setPreviewUrl(url);
    setSelectedFile(null);
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in">
      <div
        className="w-full max-w-lg bg-white border border-[#D5DCE3] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#111827] animate-in zoom-in-95"
        role="dialog"
        aria-modal="true"
        aria-label="Upload Profile Picture"
      >
        {/* Header: White #FFFFFF with subtle structure */}
        <div className="p-4 sm:p-5 bg-white border-b border-[#D5DCE3] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#17365D] text-[#FFED03] flex items-center justify-center shadow-xs">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#111827]">
                User Profile Picture
              </h3>
              <p className="text-xs text-[#667085]">
                Upload your cadre photograph or select an official identity emblem.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#667085] hover:text-[#111827] rounded-lg hover:bg-[#F4F6F8] transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-6 bg-[#F4F6F8] text-xs">
          {/* Error Banner */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-[#C62828] rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Banner */}
          {saveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-[#218739] rounded-xl flex items-center gap-2 font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Profile picture updated successfully!</span>
            </div>
          )}

          {/* Main Avatar Preview & Action Box */}
          <div className="p-5 bg-white rounded-2xl border border-[#D5DCE3] shadow-xs flex flex-col sm:flex-row items-center gap-5">
            {/* Circular Avatar Container */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-3 border-[#17365D] shadow-md overflow-hidden bg-slate-100 flex items-center justify-center">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={user?.name || 'Profile photo preview'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#17365D] text-[#FFED03] font-black text-2xl sm:text-3xl flex items-center justify-center">
                    {initials}
                  </div>
                )}
              </div>

              {/* Status Badge */}
              <div
                className="absolute bottom-0 right-0 p-1.5 rounded-full bg-white border border-[#D5DCE3] shadow-xs"
                title={previewUrl ? 'Active Profile Picture' : 'No photo uploaded'}
              >
                {previewUrl ? (
                  <CheckCircle2 className="w-4 h-4 text-[#218739]" />
                ) : (
                  <User className="w-4 h-4 text-[#667085]" />
                )}
              </div>
            </div>

            {/* Avatar Details & Controls */}
            <div className="space-y-2 text-center sm:text-left flex-1">
              <div>
                <h4 className="font-bold text-sm text-[#111827]">
                  {user?.name || 'Authorized Officer'}
                </h4>
                <p className="text-xs text-[#667085] font-mono">
                  {user?.role} &bull; {user?.district || 'National Secretariat'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 bg-[#17365D] hover:bg-[#1F4E79] text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Photo</span>
                </button>

                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-[#C62828] border border-red-200 font-semibold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#667085]">
                JPEG, PNG, or WebP &bull; Maximum file size 5MB
              </p>
            </div>
          </div>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`p-6 border-2 border-dashed rounded-2xl text-center cursor-pointer transition ${
              isDragging
                ? 'border-[#F6C744] bg-amber-50/50'
                : 'border-[#D5DCE3] bg-white hover:border-[#1F4E79] hover:bg-slate-50/50'
            }`}
          >
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#17365D]">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-[#111827]">
                  Click to browse or drag and drop your photo here
                </p>
                <p className="text-[#667085] text-[11px] mt-0.5">
                  High-contrast cadre portraits recommended for official badge verification
                </p>
              </div>
            </div>
          </div>

          {/* Preset Patriotic Cadre Identity Avatars */}
          <div className="p-4 bg-white rounded-2xl border border-[#D5DCE3] space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
              <Sparkles className="w-4 h-4 text-[#F6C744]" />
              <span>Or Select an Official Cadre Identity Crest</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRESET_AVATARS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.url)}
                  className={`p-2.5 rounded-xl border flex flex-col items-center gap-2 transition cursor-pointer ${
                    previewUrl === preset.url
                      ? 'border-[#17365D] bg-slate-50 ring-2 ring-[#17365D]/20 shadow-xs'
                      : 'border-[#D5DCE3] hover:border-[#1F4E79] hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="w-10 h-10 rounded-full object-cover shadow-2xs"
                  />
                  <span className="text-[10px] font-semibold text-[#111827] text-center leading-tight">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-[#D5DCE3] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[#667085] hover:text-[#111827] font-semibold text-xs rounded-xl hover:bg-[#F4F6F8] transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isProcessing || !previewUrl || previewUrl === user?.avatarUrl}
            onClick={handleSave}
            className={`flex items-center gap-1.5 px-5 py-2 font-bold text-xs rounded-xl transition shadow-xs cursor-pointer ${
              isProcessing || !previewUrl || previewUrl === user?.avatarUrl
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-[#F6C744] hover:bg-[#FFED03] text-[#111111] border border-[#D99A00]'
            }`}
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Save Profile Photo</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
