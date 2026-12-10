import type { Pair } from './engine';

export const samples: { title: Pair; text: Pair }[] = [
  { title: ['Fake job offer', 'फर्जी नौकरी'], text: ['Congratulations! You have been selected for a remote data entry job. Pay ₹850 as a registration fee immediately to confirm your position.', 'बधाई! डेटा एंट्री की नौकरी पक्की करने के लिए तुरंत ₹850 पंजीकरण शुल्क जमा करें।'] },
  { title: ['Bank KYC', 'बैंक KYC'], text: ['SBI ALERT: Your KYC has expired. Your account will be blocked. Share your OTP immediately at https://sbi-verify.example/kyc', 'SBI सूचना: KYC अपडेट करें या खाता बंद हो जाएगा। तुरंत अपना OTP भेजें। https://sbi-verify.example/kyc'] },
  { title: ['UPI payment', 'UPI भुगतान'], text: ['Your refund is ready. Scan the QR to receive ₹750 and approve the collect request in your UPI app.', 'आपका रिफंड तैयार है। ₹750 पाने के लिए QR स्कैन करें और कलेक्ट अनुरोध स्वीकार करें।'] },
  { title: ['Fake investment', 'फर्जी निवेश'], text: ['Get guaranteed daily returns through our private group. Transfer ₹500 now and double your money this week.', 'निजी ग्रुप से इस सप्ताह अपना पैसा दोगुना करें। अभी ₹500 UPI से भेजें।'] },
  { title: ['Lottery scam', 'लॉटरी की ठगी'], text: ['You won the lottery! Pay the processing fee immediately to release your winnings.', 'आपने लॉटरी जीती है! इनाम पाने के लिए तुरंत प्रोसेसिंग शुल्क जमा करें।'] },
  { title: ['Legitimate message', 'सामान्य संदेश'], text: ['Reminder: Your library books are due on Friday. You can return them at the main desk during opening hours.', 'याद दिला दें: पुस्तकालय की किताबें शुक्रवार तक मुख्य काउंटर पर वापस कर दें।'] },
];
