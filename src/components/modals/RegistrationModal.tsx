import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  X,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  MapPin,
  FileCheck2,
  WifiOff,
  User,
  Sparkles,
  Camera,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { UGANDA_REGIONS, DIASPORA_REGIONS } from '../../data/geographyData';
import {
  createUploadId,
  MEMBER_PHOTO_MAX_BYTES,
  validateMediaFile,
} from '../../utils/privateMediaStorage';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (appId: string) => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { registerMember, checkNINValidity, detectDuplicates, isOnline } = useApp();
  const { user } = useAuth();

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [nin, setNin] = useState('');
  const [phone, setPhone] = useState('+256 ');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [dob, setDob] = useState('1995-06-15');
  const [address, setAddress] = useState('');

  // Party Assignment
  const [region, setRegion] = useState('Central');
  const [district, setDistrict] = useState('Kampala');
  const [county, setCounty] = useState('Central Division');
  const [subcounty, setSubcounty] = useState('Kampala Central');
  const [ward, setWard] = useState('Nakasero I');
  const [village, setVillage] = useState('Kagugube');
  const [role, setRole] = useState('Member');
  const [registrationSource, setRegistrationSource] = useState<'Mobilizer Field' | 'Community Meeting' | 'Office Walk-in' | 'Online Portal' | 'Diaspora Chapter'>('Mobilizer Field');

  // Student specific
  const [isStudent, setIsStudent] = useState(false);
  const [institution, setInstitution] = useState('');

  // Diaspora specific
  const [diasporaCountry, setDiasporaCountry] = useState('United Kingdom');
  const [diasporaChapter, setDiasporaChapter] = useState('London & Midlands Chapter');

  // Credential
  const [credentialType, setCredentialType] = useState<'National ID' | 'Passport' | 'Voter Card' | 'Cadre Certificate' | 'Student ID'>('National ID');
  const [credentialNumber, setCredentialNumber] = useState('');
  const [credentialIssueDate, setCredentialIssueDate] = useState('2020-01-10');
  const [credentialExpiryDate, setCredentialExpiryDate] = useState('2030-01-10');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submissionResult, setSubmissionResult] = useState<{ appId: string; offline?: boolean } | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoUploadId, setPhotoUploadId] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedPhoto) {
      setPhotoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedPhoto);
    setPhotoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedPhoto]);

  // Sync credential number to NIN if National ID
  useEffect(() => {
    if (credentialType === 'National ID' && nin) {
      setCredentialNumber(nin.trim().toUpperCase());
    }
  }, [credentialType, nin]);

  // Update district dropdown when region changes
  const availableDistricts = region === 'Diaspora'
    ? ['United Kingdom', 'United States', 'Canada', 'United Arab Emirates', 'Kenya', 'South Africa']
    : UGANDA_REGIONS.find((r) => r.name === region)?.districts.map((d) => d.name) || ['Kampala', 'Wakiso'];

  useEffect(() => {
    if (!availableDistricts.includes(district)) {
      setDistrict(availableDistricts[0] || 'Kampala');
    }
  }, [region, availableDistricts, district]);

  if (!isOpen) return null;

  // Real-time validations
  const ninCheck = checkNINValidity(nin);
  const duplicateCheck = detectDuplicates(nin, phone, credentialNumber);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !nin.trim() || !phone.trim()) return;
    if (!selectedPhoto) {
      setPhotoError('A current member photograph is required for this beta application.');
      setStep(1);
      return;
    }

    setPhotoError(null);
    setSubmissionError(null);
    setIsSubmitting(true);

    try {
      const result = await registerMember({
        fullName: fullName.trim(),
        nin: nin.trim().toUpperCase(),
        phone: phone.trim(),
        email: email.trim(),
        gender,
        dob,
        address: address.trim(),
        region,
        district,
        county,
        subcounty,
        ward,
        village,
        role,
        registrationSource,
        isStudent,
        institution,
        diasporaCountry: region === 'Diaspora' ? diasporaCountry : undefined,
        diasporaChapter: region === 'Diaspora' ? diasporaChapter : undefined,
        credentialType,
        credentialNumber: credentialNumber.trim().toUpperCase() || nin.trim().toUpperCase(),
        credentialIssueDate,
        credentialExpiryDate,
        profilePhoto: selectedPhoto || undefined,
        photoStorageId: photoUploadId || undefined,
      });

      setSubmissionResult({
        appId: result.applicationId,
        offline: !isOnline,
      });

      if (onSuccess) {
        onSuccess(result.applicationId);
      }
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : 'Registration could not be saved. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFullName('');
    setNin('');
    setPhone('+256 ');
    setEmail('');
    setAddress('');
    setCredentialNumber('');
    setSelectedPhoto(null);
    setPhotoUploadId(null);
    setPhotoError(null);
    setSubmissionError(null);
    setSubmissionResult(null);
    setStep(1);
  };

  const handleClose = () => {
    setSelectedPhoto(null);
    setPhotoUploadId(null);
    setPhotoError(null);
    setSubmissionError(null);
    onClose();
  };

  const handlePhotoSelection = async (file?: File) => {
    setPhotoError(null);
    if (!file) return;
    try {
      await validateMediaFile(file, { maxBytes: MEMBER_PHOTO_MAX_BYTES });
      setSelectedPhoto(file);
      setPhotoUploadId(createUploadId());
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Unable to use this image.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in">
      <div
        className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-200"
        role="dialog"
        aria-modal="true"
        aria-label="Cadre Registration"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <span>Cadre Registration & Onboarding</span>
                {!isOnline && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-700 rounded-full flex items-center gap-1">
                    <WifiOff className="w-3 h-3" />
                    Offline Mode
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                Official Patriotic League of Uganda cadre membership enrollment
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close form"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success View */}
        {submissionResult ? (
          <div className="p-8 text-center space-y-4 my-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-black text-white">Registration Submitted Successfully</h3>
              <p className="text-xs text-slate-300 mt-1">
                {submissionResult.offline
                  ? 'Record queued on this device. This demo does not synchronize records or images to a central server.'
                  : 'Application saved in this browser. No server API is configured, so it has not been sent to a central queue.'}
              </p>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 max-w-sm mx-auto text-left space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Application ID:</span>
                <span className="font-mono font-black text-amber-400">{submissionResult.appId}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Cadre Name:</span>
                <span className="font-bold text-white">{fullName}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">District:</span>
                <span className="text-slate-200">{district}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Status:</span>
                <span className="text-amber-400 font-semibold">Pending Verification</span>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition"
              >
                Register Another Cadre
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition shadow-md"
              >
                Close & Return
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
            {/* Step navigation tabs */}
            <div className="flex border-b border-slate-800 bg-slate-950 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-2 border-b-2 transition ${
                  step === 1
                    ? 'border-amber-400 text-amber-400 bg-slate-900/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">1</span>
                <span>Personal Info</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-2 border-b-2 transition ${
                  step === 2
                    ? 'border-amber-400 text-amber-400 bg-slate-900/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">2</span>
                <span>Party Assignment</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-2 border-b-2 transition ${
                  step === 3
                    ? 'border-amber-400 text-amber-400 bg-slate-900/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-slate-800 text-[10px] flex items-center justify-center font-bold">3</span>
                <span>Credentials & Review</span>
              </button>
            </div>

            {/* Step Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              {submissionError && (
                <p role="alert" className="rounded-lg border border-red-800 bg-red-950/50 px-3 py-2 text-red-300">
                  {submissionError}
                </p>
              )}
              {step === 1 && (
                <div className="space-y-3.5 animate-in fade-in">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      Full Legal Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Baptist Ochieng"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-2.5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
                      {photoPreviewUrl ? (
                        <img src={photoPreviewUrl} alt="Selected member photograph preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-500">
                          <User className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <label className="flex cursor-pointer items-center gap-1.5 text-slate-200 font-semibold">
                        <Camera className="h-3.5 w-3.5 text-amber-400" />
                        Member photograph <span className="text-red-400 font-bold">(required)</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          capture="user"
                          onChange={(event) => {
                            void handlePhotoSelection(event.target.files?.[0]);
                            event.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {selectedPhoto ? `${selectedPhoto.name} selected` : 'Upload a clear current photo · JPEG, PNG, or WebP · max 5 MB'}
                      </p>
                      {photoError && <p role="alert" className="mt-1 text-[11px] text-red-400">{photoError}</p>}
                    </div>
                    {selectedPhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPhoto(null);
                          setPhotoUploadId(null);
                          setPhotoError(null);
                        }}
                        aria-label="Remove selected member photograph"
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* NIN with Live NIRA validation (Item 16) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-300 font-bold">
                        National ID Number (NIN) <span className="text-red-400">*</span>
                      </label>
                      <span className="text-[10px] text-slate-400">NIRA 14-char format</span>
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={14}
                      placeholder="e.g. CM820011018GAA"
                      value={nin}
                      onChange={(e) => setNin(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono tracking-wider focus:outline-none focus:border-amber-400"
                    />
                    {nin && !ninCheck.isValid && (
                      <p className="text-[11px] text-amber-400 mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{ninCheck.error}</span>
                      </p>
                    )}
                    {nin && ninCheck.isValid && (
                      <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Format compliant with NIRA standard.</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        Phone Number <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+256 700 000 000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Email Address</label>
                      <input
                        type="email"
                        placeholder="cadre@plu.ug"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Gender</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">Residential Address / Plot / Street</label>
                    <input
                      type="text"
                      placeholder="e.g. Plot 12 Nakasero Hill Road"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3.5 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Geographic Region</label>
                      <select
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      >
                        <option value="Central">Central Region</option>
                        <option value="Eastern">Eastern Region</option>
                        <option value="Northern">Northern Region</option>
                        <option value="Western">Western Region</option>
                        <option value="Diaspora">Diaspora Chapter</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        {region === 'Diaspora' ? 'Country' : 'District'}
                      </label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      >
                        {availableDistricts.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {region === 'Diaspora' ? (
                    <div className="p-3 bg-blue-950/60 border border-blue-800 rounded-xl space-y-2">
                      <label className="block text-amber-300 font-bold">Diaspora Chapter</label>
                      <input
                        type="text"
                        value={diasporaChapter}
                        onChange={(e) => setDiasporaChapter(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">County / Division</label>
                        <input
                          type="text"
                          value={county}
                          onChange={(e) => setCounty(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">Sub-county / TC</label>
                        <input
                          type="text"
                          value={subcounty}
                          onChange={(e) => setSubcounty(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">Parish / Ward</label>
                        <input
                          type="text"
                          value={ward}
                          onChange={(e) => setWard(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Assigned Cadre Role</label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      >
                        <option value="Member">Ordinary Cadre Member</option>
                        <option value="Mobilizer">Ground Cadre Mobilizer</option>
                        <option value="Coordinator">Parish / Sub-county Coordinator</option>
                        <option value="District Officer">District Cadre Officer</option>
                        <option value="Chairperson">Local Unit Chairperson</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Registration Source</label>
                      <select
                        value={registrationSource}
                        onChange={(e) => setRegistrationSource(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      >
                        <option value="Mobilizer Field">Mobilizer Field Visit</option>
                        <option value="Community Meeting">Community / Baraza Meeting</option>
                        <option value="Office Walk-in">Secretariat Walk-in</option>
                        <option value="Online Portal">Online Enlistment</option>
                        <option value="Diaspora Chapter">Diaspora Gathering</option>
                      </select>
                    </div>
                  </div>

                  {/* Student Cadre Check (Item 35) */}
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <label className="flex items-center gap-2 text-slate-200 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={isStudent}
                        onChange={(e) => setIsStudent(e.target.checked)}
                        className="w-4 h-4 accent-amber-400 rounded"
                      />
                      <span>Is this applicant enrolled as a Student Cadre?</span>
                    </label>

                    {isStudent && (
                      <input
                        type="text"
                        placeholder="Institution Name (e.g. Makerere University, Kyambogo, MUST...)"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-amber-400"
                      />
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Credential Type</label>
                      <select
                        value={credentialType}
                        onChange={(e) => setCredentialType(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      >
                        <option value="National ID">National Identification Card (NIRA)</option>
                        <option value="Passport">Ugandan Passport</option>
                        <option value="Voter Card">Electoral Commission Voter Card</option>
                        <option value="Cadre Certificate">PLU Cadre Orientation Certificate</option>
                        <option value="Student ID">University / College Student ID</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Credential Number</label>
                      <input
                        type="text"
                        value={credentialNumber}
                        onChange={(e) => setCredentialNumber(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Issue Date</label>
                      <input
                        type="date"
                        value={credentialIssueDate}
                        onChange={(e) => setCredentialIssueDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={credentialExpiryDate}
                        onChange={(e) => setCredentialExpiryDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  {/* Duplicate Detection Alert (Item 20) */}
                  <div className="p-3.5 rounded-xl border bg-slate-950 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        <span>Pre-Flight Duplicate Detection:</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-black text-[10px] ${
                          duplicateCheck.status === 'No Match'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-red-950 text-red-300 border border-red-800'
                        }`}
                      >
                        {duplicateCheck.status}
                      </span>
                    </div>

                    {duplicateCheck.matches.length > 0 ? (
                      <div className="text-[11px] text-amber-300 space-y-0.5 pt-1">
                        {duplicateCheck.matches.map((m, idx) => (
                          <p key={idx}>⚠️ {m}</p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400">
                        Zero conflicting NIN, phone numbers, or credentials detected in the system.
                      </p>
                    )}
                  </div>

                  {/* Offline notice */}
                  {!isOnline && (
                    <div className="p-3 bg-amber-950/60 border border-amber-700/80 rounded-xl text-amber-200 text-xs flex items-start gap-2.5">
                      <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block">Offline Mode Active</span>
                        <span>
                          This registration and any selected photograph will be queued on this device. Central synchronization is not configured in this demo.
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
              <div>
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s - 1) as any)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition text-xs"
                  >
                    Back
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-bold rounded-xl transition text-xs"
                >
                  Cancel
                </button>

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s + 1) as any)}
                    disabled={step === 1 && (!fullName || !nin)}
                    className="px-5 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-bold rounded-xl transition text-xs cursor-pointer"
                  >
                    Next Step
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting || !fullName || !nin}
                    className="flex items-center gap-1.5 px-6 py-2 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 text-slate-950 font-bold rounded-xl transition text-xs shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isSubmitting ? 'Processing...' : 'Submit Registration'}</span>
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
