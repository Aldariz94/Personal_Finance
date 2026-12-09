import { useState } from 'react';
import { SCHOOL_INITIALS, SCHOOL_LOGO_URL, SCHOOL_NAME } from '../lib/config';
import { cx } from '../lib/utils';

/** Logo del colegio (logo.png); si no está disponible muestra un monograma institucional. */
export function SchoolLogo({ size = 40, className }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!failed) {
    return (
      <img
        src={SCHOOL_LOGO_URL}
        alt={`Logo ${SCHOOL_NAME}`}
        width={size}
        height={size}
        onError={() => setFailed(true)}
        className={cx('shrink-0 rounded-lg bg-white object-contain p-0.5', className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={cx('flex shrink-0 items-center justify-center rounded-full bg-white ring-2 ring-gold-500', className)}
      style={{ width: size, height: size }}
      title={SCHOOL_NAME}
      aria-label={`Logo ${SCHOOL_NAME}`}
    >
      <span className="font-semibold tracking-wide text-brand-900" style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: size * 0.38 }}>
        {SCHOOL_INITIALS}
      </span>
    </div>
  );
}
