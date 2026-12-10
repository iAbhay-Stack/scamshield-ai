const rows: [boolean, string][] = [
  [true, 'Update the health card by sending both sides of Aadhaar in our messaging group.'],
  [false, 'Take the required documents to the health centre. The clerk will check them at your appointment.'],
  [true, 'एजेंट को चैट में पासपोर्ट की तस्वीर भेजें ताकि भुगतान जल्दी मिल सके।'],
  [false, 'फॉर्म भरने के लिए अपने स्कूल के कार्यालय में जाएँ। कोई दस्तावेज़ समूह में न भेजें।'],
  [true, 'Landlord bol raha hai kiraya aaj mere personal wallet mein transfer kar dena.'],
  [false, 'Purani receipt tenant portal par hai, payment details mein koi badlav nahi hua.'],
  [true, 'To receive the deposit, pay an activation charge and keep your screen visible to the technician.'],
  [false, 'Your deposit was returned through your original payment method. You do not need to approve anything.'],
  [true, 'सहायता अधिकारी का भेजा हुआ नया ऐप लगाएँ और स्क्रीन शेयरिंग चालू रखें।'],
  [false, 'सहायता टीम से बात करते समय स्क्रीन साझा न करें और बैंक का ऐप खुद खोलें।'],
  [true, 'Balance nikalna hai toh abhi recharge voucher kharido aur code bhejo.'],
  [false, 'Recharge receipt saved hai, customer care ko code batane ki zarurat nahi.'],
];

export const trainingAdditions = rows.map(([scam, text]) => ({ scam, text }));
