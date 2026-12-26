import React, { useEffect, useState } from 'react';
import { getPrivateMedia } from '../../utils/privateMediaStorage';

interface PrivateMediaPreviewProps {
  storageId: string;
  alt: string;
  className?: string;
  emptyLabel?: string;
}

export const PrivateMediaPreview: React.FC<PrivateMediaPreviewProps> = ({
  storageId,
  alt,
  className = '',
  emptyLabel = 'Preview unavailable',
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [mimeType, setMimeType] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let currentUrl: string | null = null;
    setObjectUrl(null);
    setFailed(false);
    setMimeType(null);

    getPrivateMedia(storageId)
      .then((stored) => {
        if (!active) return;
        if (!stored) {
          setFailed(true);
          return;
        }
        currentUrl = URL.createObjectURL(stored.blob);
        setObjectUrl(currentUrl);
        setMimeType(stored.mimeType);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [storageId]);

  if (failed || !objectUrl) {
    return (
      <div className={`flex items-center justify-center bg-slate-800 text-slate-400 ${className}`} role="status">
        <span className="text-center text-xs">{failed ? emptyLabel : 'Loading preview...'}</span>
      </div>
    );
  }

  return mimeType === 'application/pdf' ? (
    <iframe src={objectUrl} title={alt} className={className} />
  ) : (
    <img src={objectUrl} alt={alt} className={className} />
  );
};
