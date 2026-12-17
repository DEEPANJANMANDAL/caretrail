import type { LangCode } from '../types.ts';

export interface LanguageOption {
  code: LangCode;
  label: string;
  native: string;
  speechLocale: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', native: 'English', speechLocale: 'en-IN' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা', speechLocale: 'bn-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', speechLocale: 'hi-IN' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ', speechLocale: 'or-IN' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', speechLocale: 'ta-IN' },
  { code: 'ne', label: 'Nepali', native: 'नेपाली', speechLocale: 'ne-NP' }
];

export interface TranslationBundle {
  tagline: string;
  syntheticBadge: string;
  nav: {
    timeline: string;
    briefing: string;
    capture: string;
    whatsapp: string;
    demo: string;
    map: string;
    settings: string;
  };
  actions: {
    watchDemo: string;
    emergency112: string;
    resetDemo: string;
    caregiverMode: string;
    shareQr: string;
    askAi: string;
    confirmSave: string;
    runOcr: string;
  };
  timeline: {
    followUpTitle: string;
    checklistTitle: string;
    newestTitle: string;
    timelineTitle: string;
    glossaryTitle: string;
    addVisit: string;
  };
  briefing: {
    title: string;
    subtitle: string;
    cueLabel: string;
    safetyAlerts: string;
    allergies: string;
    newestReports: string;
    currentMeds: string;
    stoppedMeds: string;
    memoryInspector: string;
  };
  capture: {
    title: string;
    subtitle: string;
    confirmBanner: string;
  };
  whatsapp: {
    deskTitle: string;
    deskSubtitle: string;
    pharmacyTitle: string;
    pharmacySubtitle: string;
    checkBtn: string;
  };
  map: {
    sosTitle: string;
    nearbyTitle: string;
  };
  settings: {
    privacyTitle: string;
    cloudTitle: string;
    aiTitle: string;
    reviewTitle: string;
  };
  demoSteps: Array<{
    step: string;
    title: string;
    caption: string;
  }>;
}

export const TRANSLATIONS: Record<LangCode, TranslationBundle> = {
  en: {
    tagline: 'The medical record that travels with the patient',
    syntheticBadge: 'Synthetic Demo Data · Kolkata SSKM–NRS Loop',
    nav: {
      timeline: 'Timeline',
      briefing: '30s Briefing',
      capture: 'Capture Studio',
      whatsapp: 'WhatsApp & Rx',
      demo: 'Demo Video',
      map: 'Care & SOS',
      settings: 'Settings'
    },
    actions: {
      watchDemo: 'Watch Demo',
      emergency112: 'SOS 112',
      resetDemo: 'Reset Demo',
      caregiverMode: 'Caregiver View',
      shareQr: 'Share by QR',
      askAi: 'Ask AI',
      confirmSave: 'Confirm & Save to Memory',
      runOcr: 'Run OCR & Extract'
    },
    timeline: {
      followUpTitle: 'Follow-Up & Refill Readiness',
      checklistTitle: 'Before You Walk In (30s Checklist)',
      newestTitle: 'Newest Report Wins',
      timelineTitle: 'Longitudinal Cross-Hospital Visit Timeline',
      glossaryTitle: 'Plain-Language Medical Glossary',
      addVisit: 'Add New Visit / OCR'
    },
    briefing: {
      title: '30-Second Doctor Briefing Mode',
      subtitle: 'Ultra-scannable OPD summary across SSKM, NRS, Medical College & Private Clinics',
      cueLabel: 'Reason for Today’s Visit (Briefing Cue)',
      safetyAlerts: 'Critical Safety Alerts',
      allergies: 'Active Allergies',
      newestReports: 'Newest Reports (Supersedes Older)',
      currentMeds: 'Current Medicines',
      stoppedMeds: 'Stopped / Changed Medicines',
      memoryInspector: 'What Do You Remember? (Live Patient Memory Space)'
    },
    capture: {
      title: 'Multi-Modal Capture Studio',
      subtitle: 'Type notes, speak in 6 languages, or upload prescriptions/lab slips — saved ONLY after your confirmation',
      confirmBanner: 'Mandatory Human Confirmation: Review and edit extracted fields before saving.'
    },
    whatsapp: {
      deskTitle: 'WhatsApp Front Desk Simulator',
      deskSubtitle: 'Remembers last visit, follow-up date & Bengali/English safety replies',
      pharmacyTitle: 'Pharmacy Pre-Dispense Safety Check',
      pharmacySubtitle: 'Cross-checks proposed drugs against recorded allergies & active medications',
      checkBtn: 'Check Before Dispensing'
    },
    map: {
      sosTitle: 'Emergency Care & SOS Quick-Dial (Kolkata / West Bengal)',
      nearbyTitle: 'Nearby Hospitals, Pharmacies & Labs'
    },
    settings: {
      privacyTitle: 'Privacy, Consent Controls & Memory Deletion',
      cloudTitle: 'Cloud Storage & Encrypted Vault Sync',
      aiTitle: 'AI, Capture & Language Preferences',
      reviewTitle: 'Review & Feedback'
    },
    demoSteps: [
      {
        step: '1. SAVE',
        title: 'Save SSKM Allergy & Baseline CBC',
        caption: 'Patient captures Penicillin reaction & CBC at SSKM via OCR/Voice and confirms before saving.'
      },
      {
        step: '2. RETURN',
        title: 'Return Days Later at NRS OPD',
        caption: 'Patient walks into NRS Medical College without carrying bulky paper files.'
      },
      {
        step: '3. RETRIEVE',
        title: 'Retrieve 30-Second Doctor Briefing',
        caption: 'Doctor scans QR pass; CareTrail surfaces SSKM Penicillin allergy & flags repeat CBC or Amoxicillin clash.'
      },
      {
        step: '4. CONTINUE',
        title: 'Continue Safe Care & Pharmacy Check',
        caption: 'Safe prescription dispensed, Newest Report Wins updates history, and WhatsApp reminds follow-up.'
      }
    ]
  },
  bn: {
    tagline: 'রোগীর সাথেই ভ্রমণ করা ডিজিটাল মেডিকেল রেকর্ড',
    syntheticBadge: 'নমুনা ডেমো ডেটা · কলকাতা SSKM–NRS লুপ',
    nav: {
      timeline: 'টাইমলাইন',
      briefing: '৩০-সেঃ ব্রিফিং',
      capture: 'ক্যাপচার স্টুডিও',
      whatsapp: 'হোয়াটসঅ্যাপ ও ফার্মেসি',
      demo: 'ডেমো ভিডিও',
      map: 'হাসপাতাল ও SOS',
      settings: 'সেটিংস'
    },
    actions: {
      watchDemo: 'ডেমো দেখুন',
      emergency112: 'জরুরি ১১২',
      resetDemo: 'ডেমো রিসেট',
      caregiverMode: 'কেয়ারগিভার মোড',
      shareQr: 'QR শেয়ার',
      askAi: 'AI সাহায্য',
      confirmSave: 'নিশ্চিত করে সেভ করুন',
      runOcr: 'OCR ও তথ্য বের করুন'
    },
    timeline: {
      followUpTitle: 'ফলো-আপ ও ওষুধ রিফিল ট্র্যাকার',
      checklistTitle: 'ডাক্তার দেখানোর আগে (৩০-সেঃ চেকলিস্ট)',
      newestTitle: 'সর্বশেষ রিপোর্ট প্রাধান্য',
      timelineTitle: 'হাসপাতাল জুড়ে ভিজিট টাইমলাইন',
      glossaryTitle: 'সহজ বাংলায় মেডিকেল শব্দকোষ',
      addVisit: 'নতুন ভিজিট / OCR যোগ করুন'
    },
    briefing: {
      title: '৩০-সেকেন্ড ডাক্তার ব্রিফিং মোড',
      subtitle: 'SSKM, NRS, মেডিকেল কলেজ ও প্রাইভেট ক্লিনিকের দ্রুত OPD সারাংশ',
      cueLabel: 'আজকের ভিজিটের কারণ (ব্রিফিং কিউ)',
      safetyAlerts: 'গুরুত্বপূর্ণ সুরক্ষা সতর্কতা',
      allergies: 'সক্রিয় অ্যালার্জি',
      newestReports: 'সর্বশেষ রিপোর্ট (পুরনো প্রতিস্থাপিত)',
      currentMeds: 'চলমান ওষুধ',
      stoppedMeds: 'বন্ধ / পরিবর্তিত ওষুধ',
      memoryInspector: 'কি কি মনে আছে? (লাইভ পেশেন্ট মেমরি)'
    },
    capture: {
      title: 'মাল্টি-মোডাল ক্যাপচার স্টুডিও',
      subtitle: 'লিখুন, ৬ ভাষায় বলুন বা প্রেসক্রিপশন আপলোড করুন — আপনার নিশ্চিতকরণ ছাড়া কিছুই সেভ হবে না',
      confirmBanner: 'বাধ্যতামূলক নিশ্চিতকরণ: সেভ করার আগে সব তথ্য যাচাই ও সংশোধন করুন।'
    },
    whatsapp: {
      deskTitle: 'হোয়াটসঅ্যাপ ফ্রন্ট ডেস্ক সিমুলেটর',
      deskSubtitle: 'শেষ ভিজিট, ফলো-আপ তারিখ ও বাংলা/ইংরেজি সুরক্ষা উত্তর মনে রাখে',
      pharmacyTitle: 'ফার্মেসি ওষুধ সুরক্ষা যাচাই',
      pharmacySubtitle: 'ওষুধ দেওয়ার আগে অ্যালার্জি ও চলমান ওষুধের সাথে মিলিয়ে নেয়',
      checkBtn: 'ওষুধ দেওয়ার আগে যাচাই করুন'
    },
    map: {
      sosTitle: 'জরুরি চিকিৎসা ও SOS কল (কলকাতা / পশ্চিমবঙ্গ)',
      nearbyTitle: 'নিকটবর্তী হাসপাতাল, ফার্মেসি ও ল্যাব'
    },
    settings: {
      privacyTitle: 'গোপনীয়তা, সম্মতি ও মেমরি মুছে ফেলা',
      cloudTitle: 'ক্লাউড স্টোরেজ ও এনক্রিপ্টেড সিঙ্ক',
      aiTitle: 'AI, ক্যাপচার ও ভাষার পছন্দ',
      reviewTitle: 'মতামত ও রেটিং'
    },
    demoSteps: [
      {
        step: '১. সংরক্ষণ',
        title: 'SSKM অ্যালার্জি ও প্রথম CBC সংরক্ষণ',
        caption: 'রোগী SSKM-এর Penicillin অ্যালার্জি ও CBC OCR/ভয়েস দিয়ে যাচাই করে সেভ করেন।'
      },
      {
        step: '২. প্রত্যাবর্তন',
        title: 'কয়েকদিন পর NRS OPD-তে আসা',
        caption: 'পুরনো কাগজের ফাইল ছাড়াই রোগী NRS মেডিকেল কলেজে যান।'
      },
      {
        step: '৩. পুনরুদ্ধার',
        title: '৩০-সেকেন্ড ডাক্তার ব্রিফিং দেখা',
        caption: 'ডাক্তার QR স্ক্যান করেন; CareTrail SSKM-এর অ্যালার্জি ও Amoxicillin/রিপিট CBC সতর্কতা দেখায়।'
      },
      {
        step: '৪. ধারাবাহিকতা',
        title: 'নিরাপদ চিকিৎসা ও ফার্মেসি যাচাই',
        caption: 'নিরাপদ ওষুধ দেওয়া হয়, সর্বশেষ রিপোর্ট আপডেট হয় এবং WhatsApp-এ ফলো-আপ মনে করিয়ে দেয়।'
      }
    ]
  },
  hi: {
    tagline: 'मरीज़ के साथ चलने वाला मेडिकल रिकॉर्ड',
    syntheticBadge: 'सिंथेटिक डेमो डेटा · कोलकाता SSKM–NRS लूप',
    nav: {
      timeline: 'टाइमलाइन',
      briefing: '30s ब्रीफिंग',
      capture: 'कैप्चर स्टूडियो',
      whatsapp: 'व्हाट्सएप व Rx',
      demo: 'डेमो वीडियो',
      map: 'नज़दीकी देखभाल',
      settings: 'सेटिंग्स'
    },
    actions: {
      watchDemo: 'डेमो देखें',
      emergency112: 'आपातकाल 112',
      resetDemo: 'डेमो रीसेट',
      caregiverMode: 'केयरगिवर मोड',
      shareQr: 'QR शेयर',
      askAi: 'AI मदद',
      confirmSave: 'पुष्टि करें और सहेजें',
      runOcr: 'OCR चलाएं व निकालें'
    },
    timeline: {
      followUpTitle: 'फॉलो-अप व रिफिल ट्रैकर',
      checklistTitle: 'अस्पताल जाने से पहले (30s चेकलिस्ट)',
      newestTitle: 'नवीनतम रिपोर्ट प्रमुख',
      timelineTitle: 'अस्पतालों की विज़िट टाइमलाइन',
      glossaryTitle: 'सरल चिकित्सा शब्दावली',
      addVisit: 'नई विज़िट / OCR जोड़ें'
    },
    briefing: {
      title: '30-सेकंड डॉक्टर ब्रीफिंग मोड',
      subtitle: 'SSKM, NRS, मेडिकल कॉलेज व निजी क्लिनिक का त्वरित OPD सारांश',
      cueLabel: 'आज की विज़िट का कारण',
      safetyAlerts: 'गंभीर सुरक्षा चेतावनी',
      allergies: 'सक्रिय एलर्जी',
      newestReports: 'नवीनतम रिपोर्ट (पुरानी प्रतिस्थापित)',
      currentMeds: 'वर्तमान दवाएं',
      stoppedMeds: 'बंद / बदली गई दवाएं',
      memoryInspector: 'क्या याद है? (लाइव मेमोरी स्पेस)'
    },
    capture: {
      title: 'मल्टी-मोडल कैप्चर स्टूडियो',
      subtitle: 'टाइप करें, 6 भाषाओं में बोलें, या पर्चा अपलोड करें — केवल आपकी पुष्टि के बाद ही सहेजा जाएगा',
      confirmBanner: 'अनिवार्य पुष्टि: सहेजने से पहले सभी फ़ील्ड जांचें व संपादित करें।'
    },
    whatsapp: {
      deskTitle: 'व्हाट्सएप फ्रंट डेस्क सिम्युलेटर',
      deskSubtitle: 'पिछली विज़िट, फॉलो-अप व बहुभाषी सुरक्षा उत्तर याद रखता है',
      pharmacyTitle: 'फार्मेसी सुरक्षा जांच',
      pharmacySubtitle: 'दवा देने से पहले एलर्जी व सक्रिय दवाओं से मिलान करता है',
      checkBtn: 'दवा देने से पहले जांचें'
    },
    map: {
      sosTitle: 'आपातकालीन सेवा व SOS डायल (कोलकाता)',
      nearbyTitle: 'नज़दीकी अस्पताल, फार्मेसी व लैब'
    },
    settings: {
      privacyTitle: 'गोपनीयता, सहमति व मेमोरी हटाना',
      cloudTitle: 'क्लाउड स्टोरेज व एन्क्रिप्टेड सिंक',
      aiTitle: 'AI, कैप्चर व भाषा सेटिंग्स',
      reviewTitle: 'समीक्षा व सुझाव'
    },
    demoSteps: [
      { step: '1. सहेजें', title: 'SSKM एलर्जी व CBC सहेजना', caption: 'मरीज़ SSKM से Penicillin एलर्जी व CBC पुष्टि करके सहेजता है।' },
      { step: '2. वापसी', title: 'कुछ दिनों बाद NRS OPD में वापसी', caption: 'बिना पुरानी फाइल लाए मरीज़ NRS पहुंचता है।' },
      { step: '3. पुनर्प्राप्ति', title: '30-सेकंड डॉक्टर ब्रीफिंग', caption: 'QR से डॉक्टर को SSKM की एलर्जी व Amoxicillin/रिपीट CBC चेतावनी तुरंत दिखती है।' },
      { step: '4. निरंतरता', title: 'सुरक्षित इलाज व फार्मेसी जांच', caption: 'सही दवा मिलती है और WhatsApp फॉलो-अप याद दिलाता है।' }
    ]
  },
  or: {
    tagline: 'ରୋଗୀଙ୍କ ସହିତ ଯାତ୍ରା କରୁଥିବା ମେଡିକାଲ ରେକର୍ଡ',
    syntheticBadge: 'ସିନ୍ଥେଟିକ୍ ଡେମୋ ଡାଟା · କୋଲକାତା SSKM–NRS',
    nav: {
      timeline: 'ଟାଇମଲାଇନ୍',
      briefing: '୩୦ସେ ବ୍ରିଫିଂ',
      capture: 'କ୍ୟାପଚର୍ ଷ୍ଟୁଡିଓ',
      whatsapp: 'ହ୍ୱାଟସ୍ଆପ୍ ଓ Rx',
      demo: 'ଡେମୋ ଭିଡିଓ',
      map: 'ହସ୍ପିଟାଲ ଓ SOS',
      settings: 'ସେଟିଂସ୍'
    },
    actions: {
      watchDemo: 'ଡେମୋ ଦେଖନ୍ତୁ',
      emergency112: 'ଜରୁରୀ ୧୧୨',
      resetDemo: 'ଡେମୋ ରିସେଟ୍',
      caregiverMode: 'କେୟାରଗିଭର୍ ମୋଡ୍',
      shareQr: 'QR ସେୟାର୍',
      askAi: 'AI ସହାୟତା',
      confirmSave: 'ନିଶ୍ଚିତ କରି ସେଭ୍ କରନ୍ତୁ',
      runOcr: 'OCR ଚଲାନ୍ତୁ'
    },
    timeline: {
      followUpTitle: 'ଫଲୋ-ଅପ୍ ଓ ଔଷଧ ରିଫିଲ୍ ଟ୍ରାକର୍',
      checklistTitle: 'ଡାକ୍ତରଙ୍କ ପାଖକୁ ଯିବା ପୂର୍ବରୁ (୩୦ସେ ଚେକଲିଷ୍ଟ)',
      newestTitle: 'ନୂତନତମ ରିପୋର୍ଟ ପ୍ରାଧାନ୍ୟ',
      timelineTitle: 'ହସ୍ପିଟାଲ ଭିଜିଟ୍ ଟାଇମଲାଇନ୍',
      glossaryTitle: 'ସରଳ ମେଡିକାଲ ଶବ୍ଦକୋଷ',
      addVisit: 'ନୂଆ ଭିଜିଟ୍ / OCR ଯୋଗ କରନ୍ତୁ'
    },
    briefing: {
      title: '୩୦-ସେକେଣ୍ଡ ଡାକ୍ତର ବ୍ରିଫିଂ ମୋଡ୍',
      subtitle: 'SSKM, NRS ଏବଂ ମେଡିକାଲ କଲେଜର ତ୍ୱରିତ OPD ସାରାଂଶ',
      cueLabel: 'ଆଜିର ଭିଜିଟ୍ କାରଣ',
      safetyAlerts: 'ସୁରକ୍ଷା ସତର୍କତା',
      allergies: 'ସକ୍ରିୟ ଆଲର୍ଜି',
      newestReports: 'ନୂତନତମ ରିପୋର୍ଟ',
      currentMeds: 'ଚାଲୁଥିବା ଔଷଧ',
      stoppedMeds: 'ବନ୍ଦ ହୋଇଥିବା ଔଷଧ',
      memoryInspector: 'କଣ ମନେ ଅଛି? (ମେମୋରୀ ସ୍ପେସ୍)'
    },
    capture: {
      title: 'ମଲ୍ଟି-ମୋଡାଲ୍ କ୍ୟାପଚର୍ ଷ୍ଟୁଡିଓ',
      subtitle: 'ଟାଇପ୍ କରନ୍ତୁ, କହନ୍ତୁ କିମ୍ବା ପ୍ରେସକ୍ରିପସନ୍ ଅପଲୋଡ୍ କରନ୍ତୁ — ନିଶ୍ଚିତ କରିବା ପରେ ହିଁ ସେଭ୍ ହେବ',
      confirmBanner: 'ବାଧ୍ୟତାମୂଳକ ନିଶ୍ଚିତକରଣ: ସେଭ୍ କରିବା ପୂର୍ବରୁ ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ।'
    },
    whatsapp: {
      deskTitle: 'ହ୍ୱାଟସ୍ଆପ୍ ଫ୍ରଣ୍ଟ ଡେସ୍କ ସିମୁଲେଟର୍',
      deskSubtitle: 'ଶେଷ ଭିଜିଟ୍ ଓ ଫଲୋ-ଅପ୍ ମନେ ରଖେ',
      pharmacyTitle: 'ଫାର୍ମାସି ସୁରକ୍ଷା ଯାଞ୍ଚ',
      pharmacySubtitle: 'ଔଷଧ ଦେବା ପୂର୍ବରୁ ଆଲର୍ଜି ଯାଞ୍ଚ କରେ',
      checkBtn: 'ଔଷଧ ଦେବା ପୂର୍ବରୁ ଯାଞ୍ଚ କରନ୍ତୁ'
    },
    map: {
      sosTitle: 'ଜରୁରୀକାଳୀନ ସେବା ଓ SOS କଲ୍',
      nearbyTitle: 'ନିକଟସ୍ଥ ହସ୍ପିଟାଲ, ଫାର୍ମାସି ଓ ଲ୍ୟାବ୍'
    },
    settings: {
      privacyTitle: 'ଗୋପନୀୟତା, ସମ୍ମତି ଓ ମେମୋରୀ ଡିଲିଟ୍',
      cloudTitle: 'କ୍ଲାଉଡ୍ ଷ୍ଟୋରେଜ୍ ଓ ସିଙ୍କ୍',
      aiTitle: 'AI, କ୍ୟାପଚର୍ ଓ ଭାଷା ସେଟିଂସ୍',
      reviewTitle: 'ମତାମତ ଓ ରେଟିଂ'
    },
    demoSteps: [
      { step: '୧. ସେଭ୍', title: 'SSKM ଆଲର୍ଜି ଓ CBC ସେଭ୍', caption: 'ରୋଗୀ Penicillin ଆଲର୍ଜି ନିଶ୍ଚିତ କରି ସେଭ୍ କରନ୍ତି।' },
      { step: '୨. ଫେରିବା', title: 'NRS OPD କୁ ଯିବା', caption: 'ପୁରୁଣା ଫାଇଲ୍ ବିନା NRS ରେ ପହଞ୍ଚନ୍ତି।' },
      { step: '୩. ପ୍ରାପ୍ତି', title: '୩୦-ସେକେଣ୍ଡ ଡାକ୍ତର ବ୍ରିଫିଂ', caption: 'QR ଦ୍ୱାରା ଡାକ୍ତର ଆଲର୍ଜି ଓ Amoxicillin ସତର୍କତା ଦେଖନ୍ତି।' },
      { step: '୪. ଜାରି ରଖିବା', title: 'ନିରାପଦ ଚିକିତ୍ସା ଓ ଫାର୍ମାସି', caption: 'ସଠିକ୍ ଔଷଧ ଏବଂ WhatsApp ଫଲୋ-ଅପ୍।' }
    ]
  },
  ta: {
    tagline: 'நோயாளியுடன் பயணிக்கும் மருத்துவ ஆவணம்',
    syntheticBadge: 'மாதிரி டெமோ தரவு · கொல்கத்தா SSKM–NRS',
    nav: {
      timeline: 'காலவரிசை',
      briefing: '30வி சுருக்கம்',
      capture: 'பதிவு ஸ்டுடியோ',
      whatsapp: 'வாட்ஸ்அப் & Rx',
      demo: 'டெமோ வீடியோ',
      map: 'மருத்துவமனை & SOS',
      settings: 'அமைப்புகள்'
    },
    actions: {
      watchDemo: 'டெமோ பார்க்க',
      emergency112: 'அவசரம் 112',
      resetDemo: 'டெமோ மீட்டமைப்பு',
      caregiverMode: 'பராமரிப்பாளர் நிலை',
      shareQr: 'QR பகிர்வு',
      askAi: 'AI உதவி',
      confirmSave: 'உறுதிசெய்து சேமி',
      runOcr: 'OCR மூலம் எடு'
    },
    timeline: {
      followUpTitle: 'பின்தொடர்தல் & மருந்து நிரப்புதல்',
      checklistTitle: 'செல்லும் முன் (30வி சரிபார்ப்பு பட்டியல்)',
      newestTitle: 'புதிய அறிக்கை முதன்மை',
      timelineTitle: 'மருத்துவமனை வருகை காலவரிசை',
      glossaryTitle: 'எளிய மருத்துவ சொற்கள்',
      addVisit: 'புதிய வருகை / OCR சேர்'
    },
    briefing: {
      title: '30-வினாடி மருத்துவர் சுருக்க முறை',
      subtitle: 'SSKM, NRS, மருத்துவக் கல்லூரி விரைவு OPD சுருக்கம்',
      cueLabel: 'இன்றைய வருகையின் காரணம்',
      safetyAlerts: 'முக்கிய பாதுகாப்பு எச்சரிக்கைகள்',
      allergies: 'செயலில் உள்ள ஒவ்வாமைகள்',
      newestReports: 'புதிய அறிக்கைகள்',
      currentMeds: 'தற்போதைய மருந்துகள்',
      stoppedMeds: 'நிறுத்தப்பட்ட மருந்துகள்',
      memoryInspector: 'நினைவில் உள்ளவை என்ன?'
    },
    capture: {
      title: 'பல்துறை பதிவு ஸ்டுடியோ',
      subtitle: 'தட்டச்சு செய்க, பேசுக, அல்லது சீட்டை பதிவேற்றுக — உறுதிசெய்த பிறகே சேமிக்கப்படும்',
      confirmBanner: 'கட்டாய உறுதிப்படுத்தல்: சேமிப்பதற்கு முன் அனைத்து தகவல்களையும் சரிபார்க்கவும்.'
    },
    whatsapp: {
      deskTitle: 'வாட்ஸ்அப் முன் மேசை சிமுலேட்டர்',
      deskSubtitle: 'கடைசி வருகை மற்றும் பின்தொடர்தல் தேதியை நினைவில் கொள்கிறது',
      pharmacyTitle: 'மருந்தக பாதுகாப்பு சோதனை',
      pharmacySubtitle: 'மருந்து வழங்கும் முன் ஒவ்வாமை சோதனை செய்கிறது',
      checkBtn: 'வழங்கும் முன் சரிபார்க்கவும்'
    },
    map: {
      sosTitle: 'அவசர சிகிச்சை & SOS அழைப்பு',
      nearbyTitle: 'அருகிலுள்ள மருத்துவமனைகள், மருந்தகங்கள் & ஆய்வகங்கள்'
    },
    settings: {
      privacyTitle: 'தனியுரிமை, ஒப்புதல் & நினைவக அழிப்பு',
      cloudTitle: 'கிளவுட் சேமிப்பு & ஒத்திசைவு',
      aiTitle: 'AI, பதிவு & மொழி அமைப்புகள்',
      reviewTitle: 'மதிப்பாய்வு & கருத்து'
    },
    demoSteps: [
      { step: '1. சேமி', title: 'SSKM ஒவ்வாமை & CBC சேமிப்பு', caption: 'Penicillin ஒவ்வாமை உறுதிசெய்யப்பட்டு சேமிக்கப்படுகிறது.' },
      { step: '2. திரும்பு', title: 'NRS OPD வருகை', caption: 'பழைய கோப்புகள் இன்றி NRS மருத்துவமனைக்குச் செல்கிறார்.' },
      { step: '3. பெறு', title: '30-வினாடி மருத்துவர் சுருக்கம்', caption: 'QR மூலம் மருத்துவர் ஒவ்வாமை மற்றும் Amoxicillin எச்சரிக்கையைப் பார்க்கிறார்.' },
      { step: '4. தொடர்', title: 'பாதுகாப்பான சிகிச்சை & மருந்தகம்', caption: 'பாதுகாப்பான மருந்து மற்றும் WhatsApp நினைவூட்டல்.' }
    ]
  },
  ne: {
    tagline: 'बिरामीसँगै यात्रा गर्ने डिजिटल मेडिकल रेकर्ड',
    syntheticBadge: 'सिन्थेटिक डेमो डाटा · कोलकाता SSKM–NRS',
    nav: {
      timeline: 'टाइमलाइन',
      briefing: '३०से ब्रिफिङ',
      capture: 'क्याप्चर स्टुडियो',
      whatsapp: 'ह्वाट्सएप र Rx',
      demo: 'डेमो भिडियो',
      map: 'अस्पताल र SOS',
      settings: 'सेटिङ्स'
    },
    actions: {
      watchDemo: 'डेमो हेर्नुहोस्',
      emergency112: 'आपतकालीन ११२',
      resetDemo: 'डेमो रिसेट',
      caregiverMode: 'हेरचाह मोड',
      shareQr: 'QR सेयर',
      askAi: 'AI मद्दत',
      confirmSave: 'पुष्टि गरी सेभ गर्नुहोस्',
      runOcr: 'OCR चलाउनुहोस्'
    },
    timeline: {
      followUpTitle: 'फलो-अप र औषधि रिफिल ट्र्याकर',
      checklistTitle: 'अस्पताल जानु अघि (३०से चेकलिस्ट)',
      newestTitle: 'नवीनतम रिपोर्ट प्राथमिकता',
      timelineTitle: 'अस्पताल भ्रमण टाइमलाइन',
      glossaryTitle: 'सरल मेडिकल शब्दकोश',
      addVisit: 'नयाँ भ्रमण / OCR थप्नुहोस्'
    },
    briefing: {
      title: '३०-सेकेन्ड डाक्टर ब्रिफिङ मोड',
      subtitle: 'SSKM, NRS र मेडिकल कलेजको छिटो OPD सारांश',
      cueLabel: 'आजको भ्रमणको कारण',
      safetyAlerts: 'गम्भीर सुरक्षा चेतावनीहरू',
      allergies: 'सक्रिय एलर्जी',
      newestReports: 'नवीनतम रिपोर्टहरू',
      currentMeds: 'हालका औषधिहरू',
      stoppedMeds: 'रोकिएका औषधिहरू',
      memoryInspector: 'के याद छ? (लाइभ मेमोरी स्पेस)'
    },
    capture: {
      title: 'मल्टी-मोडल क्याप्चर स्टुडियो',
      subtitle: 'टाइप गर्नुहोस्, ६ भाषामा बोल्नुहोस् वा पुर्जा अपलोड गर्नुहोस् — पुष्टि गरेपछि मात्र सेभ हुनेछ',
      confirmBanner: 'अनिवार्य पुष्टि: सेभ गर्नु अघि सबै विवरण जाँच र सम्पादन गर्नुहोस्।'
    },
    whatsapp: {
      deskTitle: 'ह्वाट्सएप फ्रन्ट डेस्क सिमुलेटर',
      deskSubtitle: 'पछिल्लो भ्रमण र फलो-अप मिति सम्झन्छ',
      pharmacyTitle: 'फार्मेसी सुरक्षा जाँच',
      pharmacySubtitle: 'औषधि दिनु अघि एलर्जी र सक्रिय औषधि जाँच गर्छ',
      checkBtn: 'औषधि दिनु अघि जाँच गर्नुहोस्'
    },
    map: {
      sosTitle: 'आपतकालीन सेवा र SOS कल',
      nearbyTitle: 'नजिकका अस्पताल, फार्मेसी र ल्याबहरू'
    },
    settings: {
      privacyTitle: 'गोपनीयता, सहमति र मेमोरी मेटाउने',
      cloudTitle: 'क्लाउड भण्डारण र सिङ्क',
      aiTitle: 'AI, क्याप्चर र भाषा सेटिङ्स',
      reviewTitle: 'समीक्षा र सुझाव'
    },
    demoSteps: [
      { step: '१. सेभ', title: 'SSKM एलर्जी र CBC सेभ', caption: 'बिरामीले Penicillin एलर्जी र CBC पुष्टि गरी सेभ गर्छन्।' },
      { step: '२. फिर्ता', title: 'NRS OPD मा फिर्ता', caption: 'पुरानो फाइल बिना NRS मेडिकल कलेज पुग्छन्।' },
      { step: '३. प्राप्त', title: '३०-सेकेन्ड डाक्टर ब्रिफिङ', caption: 'QR बाट डाक्टरले एलर्जी र Amoxicillin/CBC चेतावनी देख्छन्।' },
      { step: '४. निरन्तरता', title: 'सुरक्षित उपचार र फार्मेसी जाँच', caption: 'सुरक्षित औषधि र WhatsApp फलो-अप रिमाइन्डर।' }
    ]
  }
};

export const PLAIN_MEDICAL_GLOSSARY: Array<Record<LangCode | 'term', string>> = [
  {
    term: 'CBC (Complete Blood Count)',
    en: 'Checks red blood cells (hemoglobin), white cells (infection), and platelets.',
    bn: 'রক্তের হিমোগ্লোবিন (রক্তশূন্যতা), শ্বেত কণিকা (সংক্রমণ) ও প্লেটলেট পরীক্ষা।',
    hi: 'खून में हीमोग्लोबिन, संक्रमण (WBC) और प्लेटलेट्स की जांच।',
    or: 'ରକ୍ତରେ ହିମୋଗ୍ଲୋବିନ୍, ସଂକ୍ରମଣ ଓ ପ୍ଲେଟଲେଟ୍ ପରୀକ୍ଷା।',
    ta: 'இரத்தத்தில் ஹீமோகுளோபின், தொற்று மற்றும் பிளேட்லெட் பரிசோதனை.',
    ne: 'रगतमा हेमोग्लोबिन, संक्रमण र प्लेटलेटको जाँच।'
  },
  {
    term: 'Penicillin / Beta-Lactam Allergy',
    en: 'Avoid Amoxicillin, Ampicillin, Augmentin — can trigger severe rash or breathing trouble.',
    bn: 'Amoxicillin, Ampicillin বা Augmentin নেবেন না — তীব্র র‍্যাশ বা শ্বাসকষ্ট হতে পারে।',
    hi: 'Amoxicillin, Augmentin आदि न लें — गंभीर एलर्जी या सांस की दिक्कत हो सकती है।',
    or: 'Amoxicillin କିମ୍ବା Augmentin ନିଅନ୍ତୁ ନାହିଁ — ଗୁରୁତର ଆଲର୍ଜି ହୋଇପାରେ।',
    ta: 'Amoxicillin, Augmentin தவிர்க்கவும் — கடுமையான ஒவ்வாமை ஏற்படலாம்.',
    ne: 'Amoxicillin वा Augmentin नलिनुहोस् — गम्भीर एलर्जी हुन सक्छ।'
  },
  {
    term: 'HbA1c (7.4%)',
    en: '3-month average blood sugar level. Target for most adults is below 7.0%.',
    bn: 'গত ৩ মাসের গড় রক্তের শর্করা। সাধারণত ৭.০%-এর নিচে রাখা লক্ষ্য।',
    hi: 'पिछले 3 महीनों का औसत शुगर स्तर। सामान्य लक्ष्य 7.0% से कम होता है।',
    or: 'ଗତ ୩ ମାସର ହାରାହାରି ରକ୍ତ ଶର୍କରା ସ୍ତର।',
    ta: 'கடந்த 3 மாத சராசரி சர்க்கரை அளவு.',
    ne: 'विगत ३ महिनाको औसत रगतमा चिनीको मात्रा।'
  },
  {
    term: 'TID / BD / HS (Dose Schedule)',
    en: 'OD = once daily, BD = twice daily, TID = 3 times daily, HS = at bedtime.',
    bn: 'OD = দিনে ১ বার, BD = দিনে ২ বার, TID = দিনে ৩ বার, HS = রাতে ঘুমানোর আগে।',
    hi: 'OD = दिन में 1 बार, BD = 2 बार, TID = 3 बार, HS = रात को सोते समय।',
    or: 'OD = ଦିନକୁ ୧ ଥର, BD = ୨ ଥର, TID = ୩ ଥର, HS = ରାତି ଶୋଇବା ପୂର୍ବରୁ।',
    ta: 'OD = தினம் 1 முறை, BD = 2 முறை, TID = 3 முறை, HS = இரவு தூங்கும் முன்.',
    ne: 'OD = दिनको १ पटक, BD = २ पटक, TID = ३ पटक, HS = सुत्ने बेला।'
  }
];
