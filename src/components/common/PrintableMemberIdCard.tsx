import React, { useState } from 'react';
import {
  Printer,
  ShieldCheck,
  CheckCircle2,
  QrCode,
  MapPin,
  Calendar,
  Sparkles,
  Download,
  Building,
  Flag,
} from 'lucide-react';
import { Member } from '../../types';
import { PluLogo } from './PluLogo';

interface PrintableMemberIdCardProps {
  member: Member;
  onPrint?: () => void;
}

export const PrintableMemberIdCard: React.FC<PrintableMemberIdCardProps> = ({
  member,
  onPrint,
}) => {
  const [printLayout, setPrintLayout] = useState<'both' | 'front' | 'back'>('both');

  const handleTriggerPrint = () => {
    if (onPrint) {
      onPrint();
    }
    window.print();
  };

  const canonicalId = member.personId || member.id;
  const isExpired = new Date(member.credentialExpiryDate) < new Date('2026-10-02');

  return (
    <div className="space-y-6">
      {/* Interactive Controls Toolbar (Hidden in print via .no-print) */}
      <div className="no-print bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-400" />
          <span className="font-bold text-white">Official Cadre ID Card Generator</span>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800">
            CR80 Standard PVC Template
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Side Switcher */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setPrintLayout('both')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                printLayout === 'both' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Front & Back
            </button>
            <button
              type="button"
              onClick={() => setPrintLayout('front')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                printLayout === 'front' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Front Only
            </button>
            <button
              type="button"
              onClick={() => setPrintLayout('back')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                printLayout === 'back' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Back Only
            </button>
          </div>

          {/* Direct Print Button */}
          <button
            type="button"
            onClick={handleTriggerPrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Official ID Card</span>
          </button>
        </div>
      </div>

      {/* Printable Sheet Container */}
      <div className="printable-sheet bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-md text-slate-900 mx-auto max-w-4xl">
        {/* Printable Sheet Top Header (Shows only on paper or document preview) */}
        <div className="hidden print:flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-6">
          <div className="flex items-center gap-3">
            <PluLogo size={36} />
            <div>
              <h2 className="font-black text-sm uppercase tracking-tight text-slate-950">
                PATRIOTIC LEAGUE OF UGANDA (PLU)
              </h2>
              <p className="text-[10px] font-bold text-slate-600">
                Central Cadre Registry &bull; Official Credential Accreditation &bull; Form CR-80
              </p>
            </div>
          </div>
          <div className="text-right text-[10px] text-slate-600 font-mono">
            <span className="block font-bold text-slate-900">
              DATE: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}
            </span>
            <span>DOC-REF: PLU-ID-{canonicalId}</span>
          </div>
        </div>

        {/* Card Cards Grid: Styled specifically for high-contrast color print */}
        <div className="flex flex-col lg:flex-row items-center justify-center gap-8 print:gap-10">
          {/* FRONT OF CARD */}
          {(printLayout === 'both' || printLayout === 'front') && (
            <div className="id-card-front w-[340px] sm:w-[360px] h-[225px] sm:h-[235px] rounded-2xl p-4 shadow-xl text-slate-950 border-2 border-slate-900 relative overflow-hidden flex flex-col justify-between bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 print:shadow-none print:border-slate-800">
              {/* Subtle background national watermark */}
              <div className="absolute right-[-20px] bottom-[-20px] opacity-10 pointer-events-none">
                <PluLogo size={180} />
              </div>

              {/* Card Header */}
              <div className="relative z-10 border-b border-slate-900/40 pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PluLogo size={34} />
                    <div>
                      <h3 className="font-black text-[11px] sm:text-xs tracking-tight leading-none text-slate-950 uppercase">
                        PATRIOTIC LEAGUE OF UGANDA
                      </h3>
                      <p className="text-[8px] font-extrabold text-red-900 tracking-wider uppercase mt-0.5">
                        PLU GROUND CADRE IDENTITY CARD
                      </p>
                    </div>
                  </div>
                  {/* Security chip glyph */}
                  <div className="w-7 h-5 rounded bg-yellow-200 border border-amber-600 flex flex-col justify-around p-0.5 shrink-0 opacity-90 shadow-2xs">
                    <div className="h-[1px] bg-amber-700 w-full" />
                    <div className="h-[1px] bg-amber-700 w-full" />
                  </div>
                </div>

                {/* 🇺🇬 Uganda National Identity Stripe */}
                <div className="h-[3px] w-full flex mt-1.5 rounded-full overflow-hidden shadow-2xs">
                  <div className="flex-1 bg-slate-950" />
                  <div className="flex-1 bg-yellow-400" />
                  <div className="flex-1 bg-red-600" />
                  <div className="flex-1 bg-slate-950" />
                  <div className="flex-1 bg-yellow-400" />
                  <div className="flex-1 bg-red-600" />
                </div>
              </div>

              {/* Card Body: Photo & Cadre Data */}
              <div className="relative z-10 flex gap-3 items-center py-1 flex-1">
                {/* Cadre Avatar / Photo Box */}
                <div className="w-20 h-24 sm:w-22 sm:h-26 rounded-xl bg-slate-950 text-amber-400 border-2 border-red-700 flex flex-col items-center justify-between p-1 shrink-0 shadow-sm relative overflow-hidden">
                  <span className="text-[7px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                    PHOTO
                  </span>
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 flex items-center justify-center font-black text-xl shadow-xs">
                    {member.fullName.charAt(0)}
                  </div>
                  <span className="text-[7px] font-bold text-white bg-red-700 w-full text-center rounded py-0.2 tracking-wider">
                    CADRE
                  </span>
                </div>

                {/* Member Details */}
                <div className="min-w-0 flex-1 space-y-1 text-slate-950">
                  <div>
                    <span className="text-[7px] font-bold text-slate-800 uppercase block leading-none">
                      Cadre Full Name
                    </span>
                    <span className="font-black text-xs sm:text-sm text-slate-950 truncate block leading-tight">
                      {member.fullName}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1 text-[10px]">
                    <div>
                      <span className="text-[7px] font-bold text-slate-800 uppercase block leading-none">
                        Cadre Role
                      </span>
                      <span className="font-extrabold text-[10px] text-slate-900 truncate block">
                        {member.role}
                      </span>
                    </div>
                    <div>
                      <span className="text-[7px] font-bold text-slate-800 uppercase block leading-none">
                        National ID (NIN)
                      </span>
                      <span className="font-mono font-bold text-[9px] text-slate-900 block truncate">
                        {member.nin}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[7px] font-bold text-slate-800 uppercase block leading-none">
                      District Deployment
                    </span>
                    <span className="font-bold text-[10px] text-slate-900 truncate block">
                      {member.district} ({member.region})
                    </span>
                  </div>

                  {member.isStudent && (
                    <div className="text-[8px] font-bold text-blue-900 bg-blue-100/80 px-1 py-0.2 rounded inline-block">
                      Student Cadre: {member.institution || 'University'}
                    </div>
                  )}
                  {member.isDiaspora && (
                    <div className="text-[8px] font-bold text-purple-900 bg-purple-100/80 px-1 py-0.2 rounded inline-block">
                      Diaspora Chapter: {member.diasporaCountry}
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer: Canonical Person ID & Barcode */}
              <div className="relative z-10 border-t border-slate-900/40 pt-1.5 flex items-end justify-between text-[9px]">
                <div>
                  <span className="text-[7px] font-bold text-slate-800 uppercase block leading-none">
                    Canonical Person ID
                  </span>
                  <span className="font-mono font-black text-xs tracking-tight text-slate-950 block">
                    {canonicalId}
                  </span>
                  <span className="text-[7px] font-bold text-slate-800">
                    EXP: {member.credentialExpiryDate}
                  </span>
                </div>

                {/* Simulated Barcode */}
                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-[2px] h-4 bg-slate-950 px-1.5 py-0.5 rounded">
                    {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 3, 1, 2].map((w, i) => (
                      <div
                        key={i}
                        className="bg-amber-300 h-full"
                        style={{ width: `${w}px` }}
                      />
                    ))}
                  </div>
                  <span className="text-[6px] font-mono font-bold text-slate-900 mt-0.5">
                    {member.id}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* BACK OF CARD */}
          {(printLayout === 'both' || printLayout === 'back') && (
            <div className="id-card-back w-[340px] sm:w-[360px] h-[225px] sm:h-[235px] rounded-2xl p-4 shadow-xl text-slate-950 border-2 border-slate-900 relative overflow-hidden flex flex-col justify-between bg-gradient-to-br from-slate-100 via-amber-50 to-yellow-100 print:shadow-none print:border-slate-800">
              {/* Back Card Header */}
              <div className="border-b border-slate-300 pb-1.5 flex items-center justify-between">
                <div>
                  <span className="font-black text-[10px] text-slate-950 uppercase block">
                    CONDITIONS OF CADRE COMMISSION
                  </span>
                  <span className="text-[7px] text-slate-600 block">
                    Patriotic League of Uganda Constitution & Code of Civic Discipline
                  </span>
                </div>
                <span className="px-1.5 py-0.5 text-[8px] font-bold bg-amber-400 text-slate-950 rounded">
                  OFFICIAL
                </span>
              </div>

              {/* Back Card Terms & Motto */}
              <div className="space-y-1.5 text-[8px] text-slate-800 leading-tight">
                <p>
                  1. This card certifies that the bearer is an accredited cadre of the Patriotic League of Uganda, bound to advance patriotism, unity, civic responsibility, and peace.
                </p>
                <p>
                  2. If found, please return to any PLU District Office or Secretariat Headquarters at Plot 14 Nakasero Hill Road, Kampala, Uganda.
                </p>
                <div className="p-1.5 bg-amber-200/60 rounded-lg border border-amber-300/80 text-center font-black text-[9px] text-red-900 italic">
                  &quot;Never seek war over peace&quot;
                </div>
              </div>

              {/* Back Card Verification & Signature */}
              <div className="border-t border-slate-300 pt-1.5 flex items-center justify-between gap-2 text-[8px]">
                {/* QR Code Graphic Box */}
                <div className="flex items-center gap-2">
                  <div className="w-12 h-12 bg-white rounded border border-slate-400 p-0.5 flex flex-col items-center justify-center shadow-2xs">
                    <QrCode className="w-10 h-10 text-slate-900" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 text-[8px] block">SCAN TO VERIFY</span>
                    <span className="font-mono text-[7px] text-slate-600 block">verify.plu.ug</span>
                    <span className="text-[6px] text-emerald-700 font-bold block">✓ TAMPER-EVIDENT</span>
                  </div>
                </div>

                {/* Signature Block */}
                <div className="text-right">
                  <div className="font-serif italic font-bold text-[10px] text-slate-800 leading-none">
                    Secretary General
                  </div>
                  <div className="h-[1px] w-24 bg-slate-900 mt-1 mb-0.5 ml-auto" />
                  <span className="font-bold text-[7px] text-slate-900 uppercase block">
                    Authorized Signatory
                  </span>
                  <span className="font-mono text-[6px] text-slate-500 block">
                    National Secretariat
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Cut guide lines note (Shown on print) */}
        <div className="mt-8 pt-4 border-t border-dashed border-slate-400 text-center text-[9px] text-slate-500 font-mono hidden print:block">
          &bull; &bull; &bull; CUT ALONG THE SOLID OUTER BORDER FOR STANDARD CR-80 WALLET/BADGE INSERTION &bull; &bull; &bull;
        </div>
      </div>
    </div>
  );
};
