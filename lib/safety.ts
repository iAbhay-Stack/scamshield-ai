import { actions, categoryLabels, localize, modeLabels, riskLabels, staticEvidenceLabel, type Category, type Lang, type Pair, type Result } from './engine';

const stages: Array<{ ids: string[]; categories: Category[]; title: Pair; consequence: Pair; prevention: Pair }> = [
  {
    ids: ['brand', 'subdomain', 'userinfo', 'authority', 'family', 'kyc'], categories: ['impersonation'],
    title: ['Impersonation', 'फर्जी पहचान'],
    consequence: ['A sender could borrow a trusted identity to make a request look official.', 'भेजने वाला अनुरोध को आधिकारिक दिखाने के लिए किसी भरोसेमंद पहचान का इस्तेमाल कर सकता है।'],
    prevention: ['Verify the sender through a channel you already trust.', 'भेजने वाले की पुष्टि पहले से भरोसेमंद माध्यम से करें।'],
  },
  {
    ids: ['pressure', 'reward', 'returns', 'fee', 'receive'], categories: ['lottery', 'job', 'investment'],
    title: ['Pressure or persuasion', 'दबाव या लालच'],
    consequence: ['A deadline, reward or reassuring story could make someone act before checking.', 'समय-सीमा, इनाम या भरोसा दिलाने वाली कहानी के कारण कोई बिना जाँच किए कदम उठा सकता है।'],
    prevention: ['Pause and check the claim independently before responding.', 'जवाब देने से पहले रुकें और दावे की स्वतंत्र जाँच करें।'],
  },
  {
    ids: ['secret', 'remote', 'recovery', 'document', 'sideload'], categories: ['credentials'],
    title: ['Credential theft', 'गोपनीय जानकारी की चोरी'],
    consequence: ['If a secret is shared or remote access is granted, someone could gain control of an account.', 'गुप्त जानकारी या रिमोट ऐक्सेस देने पर कोई खाते का नियंत्रण पा सकता है।'],
    prevention: ['Keep OTPs, PINs and passwords private. Decline unexpected remote access.', 'OTP, पिन और पासवर्ड साझा न करें। अनपेक्षित रिमोट ऐक्सेस का अनुरोध ठुकराएँ।'],
  },
  {
    ids: ['upi', 'receive', 'transfer', 'fee', 'returns', 'redirect', 'delivery', 'secret', 'remote', 'recovery', 'payee', 'activation'], categories: ['payment', 'credentials', 'investment'],
    title: ['Financial harm', 'आर्थिक नुकसान'],
    consequence: ['Approving a payment or losing control of an account could lead to an unauthorised debit.', 'भुगतान मंजूर करने या खाते का नियंत्रण खोने से बिना अनुमति पैसे कट सकते हैं।'],
    prevention: ['Verify the payee independently before approving any payment.', 'भुगतान मंजूर करने से पहले प्राप्तकर्ता की स्वतंत्र पुष्टि करें।'],
  },
];

export function attackTimeline(result: Result, lang: Lang) {
  const ids = new Set(result.evidence.map(item => item.id));
  return stages.flatMap(stage => {
    const signals = stage.ids.filter(id => ids.has(id)).flatMap(id => staticEvidenceLabel(id, lang) ?? []);
    if (!signals.length) return [];
    return [{
      title: localize(stage.title, lang), consequence: localize(stage.consequence, lang),
      prevention: localize(stage.prevention, lang), signals,
    }];
  });
}

export function safetyReport(result: Result, lang: Lang) {
  const t = (en: string, hi: string) => localize([en, hi], lang);
  const heading = t('ScamShield AI Safety Report', 'ScamShield AI सुरक्षा रिपोर्ट');
  const signals = [...new Set(result.evidence.flatMap(item => staticEvidenceLabel(item.id, lang) ?? []))];
  const category = Object.hasOwn(categoryLabels, result.category) ? result.category : 'other';
  return [
    heading,
    '',
    localize(modeLabels[result.mode], lang),
    `${localize(riskLabels[result.level], lang)} · ${result.score}/100`,
    t('Heuristic assessment. This score does not express probability.', 'संकेत आधारित आकलन। यह अंक संभावना नहीं बताता।'),
    `${t('Possible category', 'संभावित श्रेणी')} — ${localize(categoryLabels[category], lang)}`,
    '',
    t('Detected evidence types', 'मिले हुए संकेतों के प्रकार'),
    ...signals.map(signal => `- ${signal}`),
    ...(!signals.length ? [t('No built-in rule matched.', 'कोई अंतर्निहित नियम लागू नहीं हुआ।')] : []),
    ...(result.ml?.verdict === 'suspicious' && !result.mlSuppressed ? [t('The local model found language similar to suspicious training examples.', 'स्थानीय मॉडल को प्रशिक्षण के संदिग्ध उदाहरणों जैसी भाषा मिली।')] : []),
    '',
    t('Recommended action', 'सुझाया गया कदम'),
    localize(actions[category], lang),
    '',
    t('Financial cyber fraud in India: contact your bank, call 1930, or visit cybercrime.gov.in.', 'भारत में वित्तीय साइबर धोखाधड़ी होने पर बैंक से संपर्क करें, 1930 पर कॉल करें या cybercrime.gov.in पर जाएँ।'),
    t('Sender identity, site ownership and destination safety remain unverified.', 'प्रेषक की पहचान, साइट का स्वामित्व और लिंक की सुरक्षा सत्यापित नहीं हैं।'),
  ].join('\n');
}
