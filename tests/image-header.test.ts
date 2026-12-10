import { expect, it } from 'vitest';
import { imageDimensions } from '../lib/image-header';

it('reads advertised PNG dimensions before allocating pixel buffers', () => {
  const header = Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,78,32,0,0,78,32]);
  expect(imageDimensions(header, 'image/png')).toEqual({ width: 20000, height: 20000 });
  expect(imageDimensions(header, 'image/webp')).toBeUndefined();
  expect(imageDimensions(header.slice(0, 20), 'image/png')).toBeUndefined();
});

it('reads JPEG and extended WebP dimensions and rejects malformed lengths', () => {
  const jpeg = Uint8Array.from([255,216,255,192,0,8,8,0,24,0,48,1]);
  expect(imageDimensions(jpeg, 'image/jpeg')).toEqual({ width: 48, height: 24 });
  expect(imageDimensions(jpeg.slice(0, -1), 'image/jpeg')).toBeUndefined();
  const webp = new Uint8Array(30);
  webp.set(new TextEncoder().encode('RIFF0000WEBPVP8X'), 0);
  webp[24] = 63;
  webp[27] = 31;
  expect(imageDimensions(webp, 'image/webp')).toEqual({ width: 64, height: 32 });
});
