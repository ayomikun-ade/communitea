import { ImageResponse } from 'next/og';
import { C, OG_SIZE, OgBrand, posterFontOptions, starPoints } from '@/lib/og/shared';

// Social preview for the homepage (and any page without its own image).
export const alt = 'CommuniTea: your WhatsApp group chat, spilled';
export const size = OG_SIZE;
export const contentType = 'image/png';

function Tape({
  text,
  bg,
  fg,
  top,
  rotate,
}: {
  text: string;
  bg: string;
  fg: string;
  top: number;
  rotate: number;
}) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        left: -120,
        top,
        width: 1500,
        padding: '12px 0',
        backgroundColor: bg,
        color: fg,
        fontSize: 26,
        letterSpacing: 1,
        transform: `rotate(${rotate}deg)`,
        whiteSpace: 'nowrap',
      }}
    >
      {`${text} `.repeat(4)}
    </div>
  );
}

export default async function OpenGraphImage() {
  const { fonts, family } = await posterFontOptions();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          backgroundColor: C.ink,
          color: C.cream,
          padding: '56px 64px',
          fontFamily: family,
          overflow: 'hidden',
        }}
      >
        <Tape
          text="OMO • ABEG • THIS MESSAGE WAS DELETED • WHO ADDED MY MUM • SEEN 2:14AM •"
          bg={C.cobalt}
          fg={C.cream}
          top={470}
          rotate={-4}
        />
        <Tape
          text="3AM MELTDOWNS • GROUP RENAMES • POLLS • DUOS • STICKER MENACES • RECEIPTS •"
          bg={C.green}
          fg={C.ink}
          top={530}
          rotate={3}
        />

        <div
          style={{
            display: 'flex',
            position: 'absolute',
            right: 40,
            top: 36,
            width: 200,
            height: 200,
            transform: 'rotate(-10deg)',
          }}
        >
          <svg width="200" height="200" viewBox="0 0 200 200">
            <polygon points={starPoints(16, 100, 78)} fill={C.green} />
          </svg>
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              top: 0,
              left: 0,
              width: 200,
              height: 200,
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: C.ink,
            }}
          >
            <div style={{ display: 'flex', fontSize: 40, lineHeight: 1 }}>FREE</div>
            <div style={{ display: 'flex', fontSize: 15, letterSpacing: 2 }}>NO LOGIN</div>
          </div>
        </div>

        <OgBrand />

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 56 }}>
          <div style={{ display: 'flex', fontSize: 92, lineHeight: 0.95 }}>Your group chat,</div>
          <div style={{ display: 'flex', fontSize: 92, lineHeight: 1.05, color: C.green }}>
            Spilled.
          </div>
          <div style={{ display: 'flex', fontSize: 24, marginTop: 18, color: C.peri }}>
            Turn your WhatsApp export into a story your group will actually open.
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts }
  );
}
