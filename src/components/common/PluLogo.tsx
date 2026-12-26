import React from 'react';
import pluLogo from '../../assets/plu-logo.jpg';

interface PluLogoProps {
  size?: number | string;
  className?: string;
  showSubtitle?: boolean;
}

export const PluLogo: React.FC<PluLogoProps> = ({
  size = 56,
  className = '',
  showSubtitle = false,
}) => {
  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <img
        src={pluLogo}
        alt="PLU Ground Cadre"
        width={size}
        height={size}
        className="object-contain drop-shadow-sm select-none"
      />

      {showSubtitle && (
        <div className="ml-3 flex flex-col">
          <span className="text-sm font-extrabold tracking-tight text-white uppercase leading-none">
            PLU GROUND CADRE
          </span>
          <span className="text-[10px] text-amber-300 font-semibold tracking-wider mt-0.5">
            Never seek war over peace
          </span>
        </div>
      )}
    </div>
  );
};
