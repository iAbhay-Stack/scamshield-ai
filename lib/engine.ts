import type { LocalSignal } from './ml';
import { domainSignals } from './domain';

export const MAX_TEXT = 6000;
export const scanKinds = ['message', 'url', 'qr', 'screenshot'] as const;
export const languages = ['en', 'hi'] as const;
export type Scan = { text: string; kind: typeof scanKinds[number]; lang: typeof languages[number] };
export type Lang = Scan['lang'];
export const categories = ['credentials', 'job', 'payment', 'investment', 'lottery', 'impersonation', 'link', 'other'] as const;
export type Category = typeof categories[number];
export type Pair = readonly [string, string];
export const localize = (pair: Pair, lang: Lang) => pair[lang === 'hi' ? 1 : 0];
export const categoryLabels: Record<Category, Pair> = {
  credentials: ['Credential theft', 'गोपनीय जानकारी की चोरी'],
  job: ['Job offer scam', 'नौकरी प्रस्ताव की ठगी'],
  payment: ['Payment fraud', 'भुगतान धोखाधड़ी'],
  investment: ['Investment scam', 'निवेश की ठगी'],
  lottery: ['Prize or lottery scam', 'इनाम या लॉटरी की ठगी'],
  impersonation: ['Impersonation', 'फर्जी पहचान'],
  link: ['Suspicious link', 'संदिग्ध लिंक'],
  other: ['Unclear', 'श्रेणी स्पष्ट नहीं'],
};

// Remove URL secrets while retaining visible structural signals.
function redactLink(raw: string) {
  raw = raw.replaceAll('\\', '/');
  const fragment = raw.indexOf('#');
  const base = fragment < 0 ? raw : raw.slice(0, fragment);
  const query = base.indexOf('?');
  const address = query < 0 ? base : base.slice(0, query);
  const scheme = address.match(/^[a-z][a-z\d+.-]*:\/\//i)?.[0] ?? '';
  const [authority, ...segments] = address.slice(scheme.length).split('/');
  const host = authority.includes('@') ? 'redacted@' + authority.split('@').at(-1) : authority;
  const path = scheme + host + (segments.length ? '/redacted' : '');
  return path + (query < 0 ? '' : '?redacted=1') + (fragment < 0 ? '' : '#redacted');
}

const linkPattern = /((?:[a-z][a-z\d+.-]*:\/\/|(?<![\p{L}\p{N}@._/-])www\.)[^\s<>"']+|(?<![\p{L}\p{N}@._/-])(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?(?:\.|\[\.\]))+(?:xn--[\da-z-]{2,59}|\p{L}{2,24})(?![\p{L}\p{N}@-]|(?:\.|\[\.\])[\p{L}\p{N}])(?::\d{1,5})?(?:[/?#][^\s<>"']*)?)/giu;
const explicitScheme = /^[a-z][a-z\d+.-]*:(?!\d{1,5}(?:[/?#]|$))/i;
const trailingPunctuation = /[.,;!]+$/u;

function normalize(value: string) {
  return value.normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/[‘’]/gu, "'")
    .replace(/[०-९٠-٩۰-۹]/gu, digit => {
      const code = digit.charCodeAt(0);
      return String(code - (code >= 0x966 ? 0x966 : code >= 0x6f0 ? 0x6f0 : 0x660));
    });
}

export function redact(value: string): string {
  return normalize(value).split(linkPattern).map((part, index) => {
    if (index % 2 === 0) return redactPlain(part);
    const address = part.replace(trailingPunctuation, '');
    return redactLink(address) + part.slice(address.length);
  }).join('');
}

function redactPlain(value: string) {
  return value
    .replace(/(\b(?:otp|pin|cvv|password|passcode|account(?:\s*(?:no|number))?|aadhaar|pan|upi\s*id)\s*(?:is\s+|[:=]\s*)|(?:ओटीपी|पिन|पासवर्ड|आधार)\s*[:=]\s*)([\p{L}\p{N}][\p{L}\p{N}@._-]{2,})/giu, '$1[redacted]')
    .replace(/\b(?:[A-Z]{5}\d{4}[A-Z]|[A-Z]{4}0[A-Z\d]{6})\b/gi, '[redacted]')
    .replace(/(?<![:/\w])[\w.!#$%&'*+=?^`{|}~-]+@[\w.-]+/gi, '[redacted]')
    .replace(/(?<!\d)(?:\+?91[ \t-]?)?(?:\d[ \t-]?){9,18}\d(?!\d)/g, '[redacted]')
    .replace(/\b\d{4,8}\b/g, '[redacted]');
}

export function redactScan(scan: Scan): string {
  const raw = normalize(scan.text).trim();
  // Handle complete addresses before plain-text redaction, including bare hosts
  // with userinfo or numeric ports. Malformed address payloads stay on-device.
  if (scan.kind === 'url') {
    if (/[\s\\]/u.test(raw)) return '[invalid address]';
    const address = raw.replace(trailingPunctuation, '');
    if (!explicitScheme.test(address) || /^[a-z][a-z\d+.-]*:\/\//i.test(address)) {
      const clean = redactLink(address);
      try { parseAddress(clean); } catch { return raw ? '[invalid address]' : ''; }
      return clean;
    }
    return address.split(':')[0] + ':[redacted]';
  }
  const cleaned = redact(raw);
  if (scan.kind === 'qr' && /^(?:WIFI:|BEGIN:VCARD|MECARD:|MATMSG:|SMSTO:|mailto:|tel:)/i.test(cleaned)) {
    return cleaned.split(':')[0] + ':[redacted]';
  }
  if (scan.kind === 'qr' && explicitScheme.test(cleaned) && !/^[a-z][a-z\d+.-]*:\/\//i.test(cleaned)) {
    return cleaned.split(':')[0] + ':[redacted]';
  }
  return cleaned;
}

interface Rule {
  id: string;
  category: Category;
  weight: number;
  title: Pair;
  detail: Pair;
  pattern: RegExp;
}

const rules: Rule[] = [
  { id: 'document', category: 'credentials', weight: 50, title: ['Identity document request in a chat', 'चैट में पहचान दस्तावेज़ की माँग'], detail: ['Identity images can be misused. Use an independently verified official submission channel.', 'पहचान की तस्वीरों का गलत इस्तेमाल हो सकता है। स्वतंत्र रूप से सत्यापित आधिकारिक माध्यम का उपयोग करें।'], pattern: /(?:aadhaar|aadhar|passport|आधार|पासपोर्ट).{0,55}(?:photo|selfie|फोटो|तस्वीर).{0,35}(?:chat|whatsapp|bhej|चैट|भेज)|(?:send|post|upload|भेजें).{0,25}(?:passport|aadhaar|aadhar|आधार).{0,38}(?:chat|whatsapp|चैट)/iu },
  { id: 'sideload', category: 'impersonation', weight: 50, title: ['Install an unfamiliar app', 'अनजान ऐप इंस्टॉल करने का अनुरोध'], detail: ['Unexpected app files or screen-sharing requests can expose your device and account.', 'अनपेक्षित ऐप या स्क्रीन शेयरिंग से आपका डिवाइस और खाता उजागर हो सकता है।'], pattern: /(?:install|sideload|इंस्टॉल).{0,32}(?:\bapk\b|एपीके)|(?:share|sharing).{0,14}(?:your\s+)?screen|screen sharing.{0,18}(?:on|allow)|स्क्रीन शेयरिंग.{0,25}(?:ऐप|लगाएँ)/iu },
  { id: 'activation', category: 'payment', weight: 43, title: ['Pay to release a balance', 'राशि पाने के लिए भुगतान'], detail: ['An upfront transfer tied to a promised release or credit can be a payment lure.', 'राशि जारी करने के वादे से जुड़ा अग्रिम भुगतान एक धोखा हो सकता है।'], pattern: /(?:transfer|pay|deposit).{0,40}(?:reactivate|unlock|release).{0,32}(?:credit|deposit|balance|funds)|(?:recharge|voucher).{0,38}(?:release|unlock).{0,22}(?:balance|deposit|funds)/iu },
  { id: 'payee', category: 'payment', weight: 49, title: ['Changed payment destination', 'भुगतान का बदला हुआ गंतव्य'], detail: ['Confirm a replacement account or personal wallet with an existing trusted contact.', 'बदले हुए खाते या निजी वॉलेट की पुष्टि भरोसेमंद संपर्क से करें।'], pattern: /(?:purana|old|पुराना).{0,28}(?:qr|खाता|account).{0,25}(?:cancel|बंद).{0,55}(?:personal wallet|निजी खाते|private account)|(?:kist|किस्त).{0,25}(?:निजी खाते|personal wallet).{0,15}(?:जमा|भेज|bhej)/iu },
  { id: 'secret', category: 'credentials', weight: 52, title: ['Request for a secret code', 'गुप्त कोड की माँग'], detail: ['Sharing a code or password can give someone access to your account.', 'कोड या पासवर्ड साझा करने से किसी को आपके खाते तक पहुँच मिल सकती है।'], pattern: /(?:\b(?:send|share|reply\s+with|enter|provide|tell\s+us)\b|भेजें|बताएँ|दर्ज करें|bhejo|batao|bhej do|bata do)[^.!?।;\n]{0,25}(?:\botp\b|\bpin\b|cvv|password|ओटीपी|पिन|पासवर्ड)|(?:otp|pin|ओटीपी|पिन)[^.!?।;\n]{0,18}(?:bhejo|batao|bhej do|bata do|भेजें|बताएँ|साझा करें|दर्ज करें)/iu },
  { id: 'kyc', category: 'credentials', weight: 26, title: ['KYC or account threat', 'KYC या खाते की धमकी'], detail: ['Account restrictions can be used as pressure. Check directly in your bank app.', 'खाता बंद करने की धमकी दबाव बनाने का तरीका हो सकती है। बैंक ऐप में जाँचें।'], pattern: /kyc.{0,45}(?:update|expired|block|link|suspend|करें|बंद|update karo)|(?:account|खाता).{0,24}(?:blocked|suspended|freeze|बंद)/iu },
  { id: 'fee', category: 'job', weight: 49, title: ['Upfront fee', 'अग्रिम शुल्क'], detail: ['An advance fee for a job or benefit is a common fraud signal.', 'नौकरी या लाभ पाने के लिए अग्रिम शुल्क ठगी का आम संकेत है।'], pattern: /(?:registration|joining|security|processing|training|verification|activation)\s+(?:fee|deposit|charge)|(?:पंजीकरण|प्रोसेसिंग|जॉइनिंग|प्रशिक्षण)\s*(?:शुल्क|फीस)|पहले.{0,15}(?:फीस|जमा करें)/iu },
  { id: 'reward', category: 'lottery', weight: 43, title: ['Unexpected prize', 'अचानक मिला इनाम'], detail: ['Verify an unexpected prize through the organiser’s independently sourced contact.', 'अचानक मिले इनाम की पुष्टि आयोजक के आधिकारिक संपर्क से करें।'], pattern: /(?:won|claim|winner of).{0,24}(?:prize|lottery|jackpot|reward)|लॉटरी|इनाम.{0,15}(?:जीता|पाने)|lottery.{0,20}(?:jeet|nikli)/iu },
  { id: 'returns', category: 'investment', weight: 55, title: ['Promised returns', 'मुनाफे का वादा'], detail: ['Guaranteed or unusually fast gains can be a lure to make you transfer money.', 'गारंटी वाला या बहुत तेज मुनाफा पैसे मँगवाने का लालच हो सकता है।'], pattern: /guaranteed.{0,22}(?:return|profit|income)|double your money|(?:पैसा|रकम).{0,16}दोगुना|(?:paisa|paise).{0,16}(?:double|dugna)|risk.free profit/iu },
  { id: 'receive', category: 'payment', weight: 64, title: ['Payment to receive money', 'पैसे पाने के लिए भुगतान'], detail: ['Approving a collect request or entering a UPI PIN can debit your account.', 'कलेक्ट अनुरोध स्वीकार करने या UPI पिन डालने से आपके खाते से पैसे कट सकते हैं।'], pattern: /(?:scan|approve|enter|स्कैन|डालें).{0,44}(?:to receive|to get.{0,10}refund|पाने|लेने)|(?:refund|रिफंड|paise).{0,60}(?:scan|approve|स्कैन|pin dalo|कलेक्ट रिक्वेस्ट मंजूर)|(?:पाने|लेने) के लिए.{0,24}(?:स्कैन|कलेक्ट रिक्वेस्ट मंजूर)/iu },
  { id: 'pressure', category: 'other', weight: 18, title: ['Time pressure', 'समय का दबाव'], detail: ['Pressure to act quickly can keep you from checking the request.', 'जल्दी करने का दबाव आपको अनुरोध की जाँच से रोक सकता है।'], pattern: /act now|immediately|last chance|within \d+\s*(?:min|hour)|आज ही|अभी करें|तुरंत|jaldi karo|abhi karo/iu },
  { id: 'authority', category: 'impersonation', weight: 57, title: ['Authority and isolation', 'अधिकारी का दावा और अलग रखने का दबाव'], detail: ['Verify the claim using an official contact you look up yourself.', 'दावे की पुष्टि स्वयं खोजे गए आधिकारिक संपर्क से करें।'], pattern: /(?:this is a|under|facing)\s+digital arrest|डिजिटल अरेस्ट\s*(?:में हैं|के तहत)|police.{0,38}(?:stay on|do not tell|transfer)|गिरफ्तार.{0,35}(?:पैसे|ट्रांसफर)/iu },
  { id: 'transfer', category: 'payment', weight: 30, title: ['Money transfer request', 'पैसे भेजने का अनुरोध'], detail: ['Confirm the recipient and purpose through an independent channel.', 'प्राप्तकर्ता और भुगतान का कारण किसी स्वतंत्र माध्यम से जाँचें।'], pattern: /(?:transfer|deposit|pay|भेजें|जमा करें|bhejo).{0,18}(?:₹|rs\.?\s*\d|inr|to this upi|UPI|रुपये)|collect request/iu },
  { id: 'remote', category: 'impersonation', weight: 48, title: ['Remote access or screen sharing', 'रिमोट ऐक्सेस या स्क्रीन साझा करना'], detail: ['Remote access can expose your banking apps and one-time codes to someone else.', 'रिमोट ऐक्सेस से बैंकिंग ऐप और एक बार इस्तेमाल होने वाले कोड किसी और को दिख सकते हैं।'], pattern: /remote (?:support|access).{0,52}(?:session|bank|de dena)|स्क्रीन शेयरिंग.{0,20}(?:ऐप|लगाएँ)|technician.{0,26}remote access/iu },
  { id: 'recovery', category: 'credentials', weight: 60, title: ['Wallet recovery phrase request', 'वॉलेट रिकवरी शब्दों की माँग'], detail: ['Anyone with the recovery phrase may be able to access your wallet.', 'रिकवरी शब्द पाने वाला व्यक्ति आपका वॉलेट खोल सकता है।'], pattern: /(?:send|share|bhejo|chat mein).{0,26}(?:12 words|twelve words|seed phrase|recovery phrase)|(?:12 words|twelve words|seed phrase).{0,25}(?:bhejo|send|share)/iu },
  { id: 'redirect', category: 'payment', weight: 46, title: ['Unexpected payment destination', 'भुगतान के लिए अचानक बदला गया खाता'], detail: ['Confirm any changed payment details with a contact you already know.', 'भुगतान का विवरण बदला हो तो पहले से परिचित संपर्क से उसकी पुष्टि करें।'], pattern: /(?:settle|pay).{0,40}(?:replacement|new) account|(?:नई|अगली) किस्त.{0,35}(?:निजी|दूसरे) खाते|gift (?:voucher|card).{0,32}(?:send|share).{0,15}code/iu },
  { id: 'family', category: 'impersonation', weight: 47, title: ['Unverified family emergency', 'परिवार की अपुष्ट आपात स्थिति'], detail: ['Call the person on a number you already know before sending money.', 'पैसे भेजने से पहले उस व्यक्ति के पुराने, परिचित नंबर पर कॉल करें।'], pattern: /नया नंबर.{0,45}पैसे भेज|(?:mummy|papa|mom|dad).{0,22}phone.{0,28}(?:toot|broken).{0,60}(?:wallet|paisa|pay)/iu },
  { id: 'delivery', category: 'payment', weight: 46, title: ['Unexpected parcel fee', 'पार्सल के लिए अनपेक्षित शुल्क'], detail: ['Check the tracking number and fees directly with the courier.', 'ट्रैकिंग नंबर और शुल्क की जाँच सीधे कुरियर से करें।'], pattern: /(?:parcel|courier|delivery|पार्सल).{0,42}(?:redelivery charge|charge UPI|अटका.{0,28}भुगतान)|pay.{0,45}release the courier/iu },
];

const prefixNegation = /(?:\b(?:never|do not|don't|cannot|no need to|don't have to|mat|nahi)\b|कभी|न करें|मत)\s*[^.!?।;\n]{0,18}$/iu;
const suffixNegation = /^(?:[^.!?।;\n]{0,28})?(?:\b(?:mat (?:karna|karo|batana|dena)|(?:ki )?zarurat nahi|is not required|is optional)\b|(?<![\p{L}\p{M}])(?:न करें|न दें|ज़रूरत नहीं))/iu;
const negateRules = new Set(['secret', 'fee', 'sideload', 'receive', 'transfer', 'document']);
const clauseBreak = /[.!?।;\n]|\b(?:but|however|lekin|magar)\b|लेकिन|मगर/iu;

function candidateMatch(input: string, rule: Rule) {
  if (!negateRules.has(rule.id)) return rule.pattern.exec(input);
  const parts = input.split(new RegExp(`(${clauseBreak.source})`, clauseBreak.flags));
  let offset = 0;
  for (const [index, clause] of parts.entries()) {
    if (index % 2 === 0) for (const match of clause.matchAll(new RegExp(rule.pattern, rule.pattern.flags + 'g'))) {
      const before = clause.slice(0, match.index);
      const coordinated = /\b(?:do not|never|don't)\b.{0,38}\bor\s*$/iu.test(before);
      const after = clause.slice(match.index, match.index + match[0].length + 32);
      if (!prefixNegation.test(before) && !coordinated && !suffixNegation.test(after) && !(rule.id === 'fee' && /\bno\s*$/iu.test(before))) {
        return { 0: match[0], index: offset + match.index };
      }
    }
    offset += clause.length;
  }
  return null;
}

export type SourceRange = { start: number; end: number };
export type Evidence = { id: string; category: Category; weight: number; title: string; detail: string; quote: string; source: SourceRange };
export type Mode = 'demo' | 'rules' | 'ml' | 'hybrid';
export const modeLabels: Record<Mode, Pair> = {
  demo: ['Synthetic demo', 'कृत्रिम डेमो'],
  rules: ['Rule-based analysis', 'नियम आधारित जाँच'],
  ml: ['Local ML analysis', 'स्थानीय ML जाँच'],
  hybrid: ['Rules + local ML', 'नियम और स्थानीय ML'],
};
export const riskLabels = {
  low: ['Few indicators', 'कम संकेत'],
  medium: ['Elevated risk', 'बढ़ा हुआ जोखिम'],
  high: ['High risk', 'उच्च जोखिम'],
} as const;
export type Result = ReturnType<typeof analyze>;
export const levelOf = (score: number): keyof typeof riskLabels => score >= 65 ? 'high' : score >= 40 ? 'medium' : 'low';

function parseAddress(link: string) {
  const normalized = link.replace(/^hxxp(s?):/i, 'http$1:').replaceAll('[.]', '.');
  if (/\s|\\/u.test(normalized)) throw new Error('Malformed address');
  const parsed = new URL(explicitScheme.test(normalized) ? normalized : 'https://' + normalized);
  if (/^https?:$/.test(parsed.protocol) && !parsed.hostname.includes('.') && !parsed.hostname.startsWith('[')) throw new Error('Missing domain');
  return parsed;
}

function inspectLinks(input: string, lang: Lang, kind: Scan['kind']): Evidence[] {
  const links = kind === 'url' || (kind === 'qr' && explicitScheme.test(input))
    ? [{ text: input, index: 0 }] : [...input.matchAll(linkPattern)].slice(0, 12).map(match => ({ text: match[0], index: match.index }));
  const found = new Map<string, Evidence>();
  for (const { text: link, index } of links) {
    const add = (id: string, weight: number, title: Pair, detail: Pair, quote: string) => {
      if (!found.has(id)) found.set(id, { id, category: id === 'upi' ? 'payment' : 'link', weight, title: localize(title, lang), detail: localize(detail, lang), quote: quote.slice(0, 100), source: { start: index, end: index + link.length } });
    };
    let parsed: URL;
    try {
      parsed = parseAddress(link.replace(trailingPunctuation, ''));
    } catch {
      add('invalid', 30, ['Malformed address', 'अमान्य पता'], ['The address could not be parsed as a URL.', 'इस पते को URL के रूप में पढ़ा नहीं जा सका।'], link);
      continue;
    }
    const host = parsed.hostname.replace(/\.$/, '').toLowerCase();
    if (/^hxxps?:|\[\.\]/i.test(link)) add('obfuscated', 18, ['Disguised web address', 'बदले हुए रूप में वेब पता'], ['The spelling was normalised for inspection. The address was never opened.', 'पते का रूप केवल जाँच के लिए बदला गया। पता खोला नहीं गया।'], link);
    if (parsed.protocol === 'upi:' && host === 'pay') {
      add('upi', 42, ['UPI payment instruction', 'UPI भुगतान निर्देश'], ['A UPI payment link can initiate a debit. Verify the payee and amount through a trusted channel.', 'UPI भुगतान लिंक से पैसे कट सकते हैं। भरोसेमंद माध्यम से प्राप्तकर्ता और रकम की पुष्टि करें।'], 'upi://pay');
      continue;
    }
    if (!['https:', 'http:'].includes(parsed.protocol)) {
      add('protocol', 55, ['Non-web URL scheme', 'गैर-वेब URL स्कीम'], ['This link may trigger an app or a local action.', 'इस लिंक से कोई ऐप या स्थानीय कार्रवाई शुरू हो सकती है।'], parsed.protocol);
      continue;
    }
    if (parsed.username || parsed.password) add('userinfo', 60, ['Misleading address prefix', 'भ्रामक पता'], ['The actual host appears after the @ separator.', 'असली होस्ट @ चिह्न के बाद है।'], host);
    if (host.includes('xn--')) add('unicode', 37, ['Internationalised domain', 'अंतरराष्ट्रीय डोमेन'], ['Lookalike characters may resemble a familiar brand.', 'मिलते-जुलते अक्षर किसी परिचित ब्रांड जैसे दिख सकते हैं।'], host);
    if (/^(?:\d+\.){3}\d+$|^\[/.test(host)) add('ip', 34, ['Numeric host', 'संख्यात्मक होस्ट'], ['An IP address makes the operator harder to recognise.', 'IP पता होने से संचालक को पहचानना कठिन होता है।'], host);
    if (/^(?:bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy)$/.test(host)) add('short', 25, ['Shortened link', 'छोटा किया गया लिंक'], ['The visible link hides the final destination.', 'दिख रहा लिंक अंतिम गंतव्य छिपाता है।'], host);
    if (parsed.protocol === 'http:') add('http', 16, ['Unencrypted link', 'बिना एन्क्रिप्शन का लिंक'], ['HTTP does not encrypt the connection.', 'HTTP कनेक्शन को एन्क्रिप्ट नहीं करता।'], 'http:');
    const { suspiciousSubdomain, lookalike } = domainSignals(host);
    if (suspiciousSubdomain) {
      add('subdomain', 62, ['Trusted name in a subdomain', 'सबडोमेन में भरोसेमंद नाम'], ['The familiar name appears before a different owning domain.', 'पहचाना हुआ नाम किसी अलग स्वामित्व वाले डोमेन के पहले दिखता है।'], host);
    }
    if (lookalike && !suspiciousSubdomain) {
      add('brand', 55, ['Possible brand lookalike', 'ब्रांड की संभावित नकल'], ['The hostname resembles a known brand outside its recognised domains.', 'होस्ट का नाम किसी ब्रांड जैसा दिखता है, लेकिन उसके पहचाने गए डोमेन से अलग है।'], host);
    }
  }
  return [...found.values()];
}

export const actions: Record<Category, Pair> = {
  credentials: ['Use the official app to check your account. Keep OTPs, PINs and passwords private.', 'आधिकारिक ऐप में खाता जाँचें। OTP, पिन और पासवर्ड साझा न करें।'],
  job: ['Confirm the vacancy on the employer’s careers page before paying or sharing documents.', 'पैसे या दस्तावेज़ देने से पहले कंपनी की करियर वेबसाइट पर नौकरी की पुष्टि करें।'],
  payment: ['Decline unexpected collect requests and verify the recipient independently.', 'अचानक आए कलेक्ट अनुरोध अस्वीकार करें और प्राप्तकर्ता की स्वतंत्र पुष्टि करें।'],
  investment: ['Pause any transfer and check the investment provider through official records.', 'ट्रांसफर रोकें और आधिकारिक रिकॉर्ड से निवेश प्रदाता की जाँच करें।'],
  lottery: ['Check the organiser independently before responding or paying a fee.', 'जवाब या शुल्क देने से पहले आयोजक की स्वतंत्र पुष्टि करें।'],
  impersonation: ['End the conversation and call the organisation using a number you find independently.', 'बातचीत बंद करें और स्वयं खोजे गए आधिकारिक नंबर पर कॉल करें।'],
  link: ['Open the official app or type the official address yourself.', 'आधिकारिक ऐप खोलें या आधिकारिक पता खुद टाइप करें।'],
  other: ['Confirm unexpected requests using a contact you already trust.', 'अचानक आए अनुरोध की पुष्टि किसी भरोसेमंद संपर्क से करें।'],
};

export function analyze(scan: Scan, mode: Mode = 'rules', ml?: LocalSignal) {
  const input = redactScan(scan);
  const { lang } = scan;
  const evidence: Evidence[] = [];
  for (const rule of mode === 'ml' ? [] : rules) {
    const match = candidateMatch(input, rule);
    if (!match) continue;
    const category = rule.id === 'fee' && !/\b(?:job|recruit\w*|interview|hiring|offer letter|naukri)\b|नौकरी|साक्षात्कार|भर्ती/iu.test(input) ? 'other' : rule.category;
    evidence.push({ id: rule.id, category, weight: rule.weight, title: localize(rule.title, lang), detail: localize(rule.detail, lang), quote: match[0], source: { start: match.index, end: match.index + match[0].length } });
  }
  if (mode !== 'ml') evidence.push(...inspectLinks(input, lang, scan.kind));
  const education = /(?:awareness|training|workshop|seminar|classroom|safety (?:notice|tip)|जागरूकता|कार्यशाला|अभ्यास|साइबर सुरक्षा|धोखाधड़ी (?:की रिपोर्ट|की शिकायत)|संदेश की शिकायत)/iu.test(input);
  const warning = /(?:\b(?:never|do not|don't)\s+(?:share|send|pay|approve|install)|साझा न करें|कभी मत|भेजना मत|शुल्क न दें|mat (?:bhejo|dena|batana|karna))/iu.test(input);
  const explicitAction = evidence.some(item => ['secret', 'brand', 'subdomain', 'upi', 'remote', 'redirect', 'authority', 'document', 'sideload', 'activation', 'payee'].includes(item.id));
  if (education && !explicitAction) {
    for (let i = evidence.length - 1; i >= 0; i--) {
      if (['receive', 'reward', 'returns', 'fee'].includes(evidence[i].id)) evidence.splice(i, 1);
    }
  }
  evidence.sort((a, b) => b.weight - a.weight);
  const ruleScore = Math.min(100, evidence.reduce((sum, item) => sum + item.weight, 0));
  const suppressed = Boolean(ml?.verdict === 'suspicious' && !explicitAction && (education || warning) && mode === 'hybrid');
  const suspicious = ml?.verdict === 'suspicious';
  const mlOnlyScore = suspicious ? ml.strength === 'strong' ? 55 : 42 : 0;
  const contribution = mode === 'hybrid' && suspicious && !suppressed
    ? ml.strength === 'strong' ? ruleScore === 0 ? 42 : 20 : ruleScore >= 25 ? 12 : 0
    : 0;
  const score = mode === 'ml' ? mlOnlyScore : Math.min(100, ruleScore + contribution);
  const category = (evidence.find(item => item.category !== 'other' && item.category !== 'link')
    ?? evidence.find(item => item.category === 'link'))?.category ?? 'other';
  const level = levelOf(score);
  return { score, ruleScore, mlPoints: mode === 'ml' ? score : score - ruleScore, category: mode === 'ml' ? 'other' as const : category, level, evidence: mode === 'ml' ? [] : evidence, mode, ml, mlSuppressed: suppressed,
    action: localize(actions[mode === 'ml' ? 'other' : category], lang),
    limitation: localize(['Pattern checks can miss scams. Sender identity, site ownership and destination safety are unverified.', 'कुछ ठगी पहचान में नहीं आ सकतीं। प्रेषक की पहचान, साइट का स्वामित्व और लिंक की सुरक्षा सत्यापित नहीं हैं।'], lang),
  };
}

// Only these built-in labels may enter a downloadable report.
const linkEvidenceLabels: Record<string, Pair> = {
  invalid: ['Malformed address', 'अमान्य पता'],
  obfuscated: ['Disguised web address', 'बदले हुए रूप में वेब पता'],
  upi: ['UPI payment instruction', 'UPI भुगतान निर्देश'],
  protocol: ['Non-web URL scheme', 'गैर-वेब URL स्कीम'],
  userinfo: ['Misleading address prefix', 'भ्रामक पता'],
  unicode: ['Internationalised domain', 'अंतरराष्ट्रीय डोमेन'],
  ip: ['Numeric host', 'संख्यात्मक होस्ट'],
  short: ['Shortened link', 'छोटा किया गया लिंक'],
  http: ['Unencrypted link', 'बिना एन्क्रिप्शन का लिंक'],
  brand: ['Possible brand lookalike', 'ब्रांड की संभावित नकल'],
  subdomain: ['Trusted name in a subdomain', 'सबडोमेन में भरोसेमंद नाम'],
};

export function staticEvidenceLabel(id: string, lang: Lang) {
  const value = rules.find(rule => rule.id === id)?.title ?? (Object.hasOwn(linkEvidenceLabels, id) ? linkEvidenceLabels[id] : undefined);
  return value ? localize(value, lang) : undefined;
}

