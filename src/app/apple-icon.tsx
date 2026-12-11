import { ImageResponse } from 'next/og';

// Home-screen icon for iOS: the Tape bubble mark on the navy brand background.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0B1033',
      }}
    >
      <svg width="124" height="124" viewBox="0 0 100 100">
        <path
          d="M20 10 H80 A14 14 0 0 1 94 24 V66 A14 14 0 0 1 80 80 H40 L16 96 L22 80 H20 A14 14 0 0 1 6 66 V24 A14 14 0 0 1 20 10 Z"
          fill="#2B3BFF"
        />
        <rect x="17" y="22" width="66" height="34" rx="8" fill="#F3EFE4" />
        <circle cx="35" cy="39" r="9" fill="#2B3BFF" />
        <circle cx="65" cy="39" r="9" fill="#2B3BFF" />
        <circle cx="35" cy="39" r="3.6" fill="#2BD96B" />
        <circle cx="65" cy="39" r="3.6" fill="#2BD96B" />
        <rect x="44" y="35.5" width="12" height="7" rx="2" fill="#2B3BFF" fillOpacity="0.55" />
        <path d="M33 72 L37 62 H63 L67 72 Z" fill="#F3EFE4" fillOpacity="0.28" />
      </svg>
    </div>,
    { ...size }
  );
}
