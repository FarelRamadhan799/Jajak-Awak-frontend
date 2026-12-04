import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

export default function Icon() {
  const logoPath = path.join(process.cwd(), 'public', 'logo.png');
  const logoBuffer = fs.readFileSync(logoPath);
  const mimeType = logoBuffer[0] === 0xff ? 'image/jpeg' : 'image/png';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          overflow: 'hidden',
        }}
      >
        <img
          src={`data:${mimeType};base64,${logoBuffer.toString('base64')}`}
          width={114}
          height={64}
        />
      </div>
    ),
    { ...size }
  );
}