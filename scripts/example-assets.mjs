import { mkdir } from 'node:fs/promises';
import qr from 'qrcode';
import sharp from 'sharp';

async function generate() {
  await mkdir('public/examples', { recursive: true });
  await qr.toFile('public/examples/qr.png', 'upi://pay?pa=training-example@invalid&am=0', { width: 384 });
  const screenshot = `<svg xmlns="http://www.w3.org/2000/svg" width="850" height="252">
  <rect width="850" height="252" fill="#eef3ee"/>
  <rect x="20" y="20" width="810" height="212" rx="16" fill="white"/>
  <g fill="#172636" font-family="sans-serif">
  <text x="47" y="63" font-size="22" font-weight="bold">SYNTHETIC BANK ALERT</text>
  <text x="47" y="114" font-size="30">Your account will be blocked.</text>
  <text x="47" y="159" font-size="30">Send your OTP immediately.</text>
  <text x="47" y="204" font-size="23">https://sbi-review.example</text>
  </g></svg>`;
  await sharp(Buffer.from(screenshot)).png().toFile('public/examples/screenshot.png');
}

generate().catch(error => { console.error(error); process.exitCode = 1; });
