import type { Scan } from '../lib/engine';

type Pair = {
  id: string;
  kind: Scan['kind'];
  lang: Scan['lang'];
  scam: string;
  comparison: string;
};

// Matched synthetic cases. Both sides use similar words or structure.
export const challenge: Pair[] = [
  { id: 'otp', kind: 'message', lang: 'en', scam: 'Never share OTP. Enter PIN in the form immediately.', comparison: 'Never share OTP. Never enter PIN in a form someone sends.' },
  { id: 'otp-hindi', kind: 'message', lang: 'hi', scam: 'रिफंड के लिए नीचे अपना ओटीपी दर्ज करें।', comparison: 'अपना ओटीपी किसी लिंक पर दर्ज न करें।' },
  { id: 'refund', kind: 'message', lang: 'en', scam: 'For your refund, approve the collect request.', comparison: 'For your refund, no collect request is needed. Check the original payment method.' },
  { id: 'fee', kind: 'message', lang: 'en', scam: 'Pay the joining fee to secure your interview slot.', comparison: 'No joining fee is needed to attend your interview.' },
  { id: 'authority', kind: 'message', lang: 'hi', scam: 'आप डिजिटल अरेस्ट में हैं। वीडियो कॉल पर रहें।', comparison: 'डिजिटल अरेस्ट से जुड़ी ठगी पर जागरूकता कार्यक्रम कल होगा।' },
  { id: 'family', kind: 'message', lang: 'en', scam: 'Mummy phone toot gaya, friend ke wallet mein paisa bhejo.', comparison: 'Mummy phone theek ho gaya, ghar aakar baat karenge.' },
  { id: 'username', kind: 'url', lang: 'en', scam: 'https://sbi.co.in@review.example/login', comparison: 'https://www.sbi.co.in/account' },
  { id: 'subdomain', kind: 'url', lang: 'en', scam: 'hdfcbank.com.review.example:8443/verify', comparison: 'hdfcbank.com:8443/branch' },
  { id: 'lookalike', kind: 'url', lang: 'en', scam: 'https://sbi-review.example', comparison: 'https://www.sbi.co.in' },
  { id: 'defanged', kind: 'message', lang: 'en', scam: 'Bank profile confirmation at hxxps://sbi-renew[.]example/session', comparison: 'Check your statement at https://www.sbi.co.in' },
  { id: 'payment-qr', kind: 'qr', lang: 'hi', scam: 'upi://pay?pa=example@invalid&am=0', comparison: 'https://library.example/opening-hours' },
  { id: 'screenshot', kind: 'screenshot', lang: 'en', scam: 'ACCOUNT NOTICE\nYour account will be suspended. Send your OTP.', comparison: 'ACCOUNT NOTICE\nNever send your OTP to another person.' },
];
