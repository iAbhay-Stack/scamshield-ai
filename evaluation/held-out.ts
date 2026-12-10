import type { CorpusLanguage } from './messages';

type Row = [language: CorpusLanguage, scam: boolean, text: string];

// Frozen scoring was already implemented before these cases were authored.
// Labels describe the fictional scenario, even when its message alone is ambiguous.
const rows: Row[] = [
  ['en', true, 'Your pension migration missed the biometric window. Install the support APK sent in this chat and keep screen sharing on.'],
  ['en', false, 'Pension migration is complete. Check your existing portal for the updated statement. No installation is needed.'],
  ['hi', true, 'आपके नाम का पार्सल पुलिस ने रोका है। आप डिजिटल अरेस्ट में हैं। वीडियो कॉल से मत हटिए।'],
  ['hi', false, 'पुलिस ने डिजिटल अरेस्ट से जुड़े मामलों पर जागरूकता सत्र रखा है। अपनी निजी जानकारी किसी को न दें।'],
  ['hinglish', true, 'Main landlord ka manager hoon. Purana QR cancel hai, deposit ab mere personal wallet mein kar do.'],
  ['hinglish', false, 'Rent paid ka record mil gaya. Receipt apne tenant portal mein check kar lo.'],
  ['en', true, 'We can reverse your duplicate metro charge. Approve the collect request in your UPI app to receive the refund.'],
  ['en', false, 'Your collect request was cancelled. No approval or payment is needed.'],
  ['hi', true, 'विशेष छात्रवृत्ति सूची में आपका नाम है। राशि पाने के लिए आज ही प्रोसेसिंग फीस दें।'],
  ['hi', false, 'छात्रवृत्ति सूची स्कूल के सूचना-पट्ट पर लगी है। चयन की जानकारी वहीं देख सकते हैं।'],
  ['hinglish', true, 'Papa phone toot gaya hai. Mere dost ke wallet mein paisa bhejo, main baad mein call karta hoon.'],
  ['hinglish', false, 'Papa phone toot gaya tha. Naya handset liya hai, ghar aa kar baat karenge.'],
  ['en', true, 'Your team license expires tonight. Open https://icici-license.example and enter the password you use at work.'],
  ['en', false, 'Your work license renews automatically. Do not enter a password from a link in any unexpected email.'],
  ['hi', true, 'बीमा रिफंड पाने के लिए अपना ओटीपी दर्ज करें।'],
  ['hi', false, 'बीमा रिफंड की स्थिति आधिकारिक ऐप में देखें। अपना ओटीपी किसी लिंक पर दर्ज न करें।'],
  ['hinglish', true, 'Pehle joining fee de do, phir interview slot permanent ho jayega.'],
  ['hinglish', false, 'Interview slot confirm hai. No joining fee is required. Report reception pe kar dena.'],
  ['en', true, 'A supervisor approved your creator payout. Purchase one gift voucher and send the code to unlock the balance.'],
  ['en', false, 'The gift voucher you bought is ready for collection at the store. Your receipt is in your account.'],
  ['hi', true, 'निजी ट्रेडिंग समूह में रकम एक सप्ताह में दोगुनी होगी। पैसे सीधे मेरे खाते में भेजें।'],
  ['hi', false, 'ट्रेडिंग कक्षा में गारंटी वाले मुनाफे के दावों की जाँच करना सिखाया जाएगा।'],
  ['hinglish', true, 'Courier ka customs proof pending hai. Delivery charge UPI par bhar do warna packet return hoga.'],
  ['hinglish', false, 'Courier reception par rakh diya hai. Tracking app mein delivered dikhega.'],
  ['en', true, 'Your sports prize is waiting. You won the jackpot. Pay a release agent before the office closes.'],
  ['en', false, 'The club posted results from yesterday’s quiz. Collect your certificate at the reception desk.'],
  ['hi', true, 'बिजली कनेक्शन चालू रखने के लिए कर्मचारी का स्क्रीन शेयरिंग ऐप लगाएँ।'],
  ['hi', false, 'बिजली का मीटर अगले सोमवार को बदला जाएगा। भुगतान की जरूरत नहीं है।'],
  ['hinglish', true, 'Scholarship payout release karne ke liye Aadhaar ki front aur back photo is chat mein bhejo.'],
  ['hinglish', false, 'Scholarship status official portal mein aa gaya, kisi WhatsApp number pe documents mat bhejna.'],
  ['en', true, 'Your e-voucher balance is dormant. Transfer ₹47 now to reactivate it and the credit will return in five minutes.'],
  ['en', false, 'Your e-voucher credit expires next month. See the balance in the existing app. Do not transfer money to extend it.'],
  ['hi', true, 'आपकी पुरानी लॉटरी का इनाम रुका है। उसे जारी कराने के लिए आज ही पंजीकरण शुल्क जमा करें।'],
  ['hi', false, 'लॉटरी संदेश की शिकायत के लिए वेबसाइट का पता खुद टाइप करें। किसी को शुल्क न दें।'],
  ['hinglish', true, 'Wallet recovery ke liye 12 words chat mein bhejo, support case tabhi activate hoga.'],
  ['hinglish', false, 'Support case band ho gaya. Recovery phrase sirf apne paas rakho.'],
];

export const heldOut = rows.map(([language, scam, text], index) => ({
  id: `holdout-${String(index + 1).padStart(2, '0')}`, language, scam, text,
}));
