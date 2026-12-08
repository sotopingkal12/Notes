import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface PhotoFrameProps {
  src?: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}

export const PhotoFrame: React.FC<PhotoFrameProps> = ({
  src,
  alt,
  className = '',
  onClick,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-paper-soft dark:bg-night-soft text-ink-muted dark:text-parchment-muted select-none ${className}`}
      >
        <ImageOff className="h-5 w-5 opacity-60" />
        <span className="text-xs px-2 text-center truncate max-w-full opacity-75">
          {alt}
        </span>
      </div>
    );
  }

  const imgEl = (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover transition-transform duration-200 ${
        onClick ? 'group-hover:scale-[1.02]' : ''
      }`}
    />
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group relative block overflow-hidden text-left cursor-pointer ${className}`}
      >
        {imgEl}
      </button>
    );
  }

  return <div className={`relative overflow-hidden ${className}`}>{imgEl}</div>;
};
