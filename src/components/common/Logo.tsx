import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  variant?: 'dark' | 'light' | 'crest' | 'mint';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  className?: string;
  to?: string;
}

const ICON_SIZE = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10 sm:h-11 sm:w-11',
  lg: 'h-12 w-12 sm:h-14 sm:w-14',
  xl: 'h-16 w-16 sm:h-20 sm:w-20',
};

const TEXT_SIZE = {
  sm: 'text-xl',
  md: 'text-2xl sm:text-[26px]',
  lg: 'text-3xl sm:text-4xl',
  xl: 'text-4xl sm:text-5xl',
};

export const Logo: React.FC<LogoProps> = ({
  variant = 'dark',
  size = 'md',
  showWordmark = true,
  className = '',
  to = '/',
}) => {
  const onDark = variant === 'light' || variant === 'crest' || variant === 'mint';
  const wordColor = onDark ? 'text-white' : 'text-navy';
  const accentColor = onDark ? 'text-mint' : 'text-[#088F5B]';

  const content = (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/logo-icon.svg"
        alt=""
        aria-hidden="true"
        className={`${ICON_SIZE[size]} flex-shrink-0 rounded-full ${onDark ? 'ring-2 ring-mint/50' : ''}`}
        loading="eager"
      />
      {showWordmark && (
        <span
          className={`font-heading font-extrabold tracking-tight leading-none whitespace-nowrap ${TEXT_SIZE[size]} ${wordColor}`}
          aria-label="WE 4 U"
        >
          WE <span className={accentColor}>4</span> U
        </span>
      )}
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        aria-label="WE 4 U home"
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-mint rounded-brand-sm inline-block"
      >
        {content}
      </Link>
    );
  }

  return content;
};
