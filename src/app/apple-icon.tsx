import { ImageResponse } from 'next/og';

// Home-screen icon for iOS: the Tea Drop mark on the navy brand background.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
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
          <path d="M50 4 C50 4 84 40 84 62 A34 34 0 0 1 16 62 C16 40 50 4 50 4 Z" fill="#2B3BFF" />
          <path d="M24 80 L10 97 L40 89 Z" fill="#2B3BFF" />
          <ellipse cx="33" cy="44" rx="5" ry="9" fill="#F3EFE4" fillOpacity="0.55" />
          <circle cx="37" cy="64" r="5.5" fill="#2BD96B" />
          <circle cx="50" cy="64" r="5.5" fill="#2BD96B" />
          <circle cx="63" cy="64" r="5.5" fill="#2BD96B" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
