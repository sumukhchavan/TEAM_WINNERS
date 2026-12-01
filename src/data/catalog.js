export const LANGS = [
  { id: 'en', label: 'English', native: 'English' },
  { id: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { id: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { id: 'mr', label: 'Marathi', native: 'मराठी' },
  { id: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { id: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { id: 'te', label: 'Telugu', native: 'తెలుగు' },
]

export const CROP_CATEGORIES = [
  { id: 'cereals', name: { en: 'Cereals', hi: 'अनाज', kn: 'ಧಾನ್ಯಗಳು', mr: 'धान्य', pa: 'ਅਨਾਜ', ta: 'தானியங்கள்', te: 'ధాನ್ಯాలు' } },
  { id: 'pulses', name: { en: 'Pulses', hi: 'दालें', kn: 'ಬೇಳೆಕಾಳುಗಳು', mr: 'डाळी', pa: 'ਦਾਲਾਂ', ta: 'பருப்புகள்', te: 'పప్పుధాನ್ಯాలు' } },
  { id: 'vegetables', name: { en: 'Vegetables', hi: 'सब्जियाँ', kn: 'ತರಕಾರಿಗಳು', mr: 'भाज्या', pa: 'ਸਬਜ਼ੀਆਂ', ta: 'காய்கறிகள்', te: 'కూరగాಯలు' } },
  { id: 'fruits', name: { en: 'Fruits', hi: 'फल', kn: 'ಹಣ್ಣುಗಳು', mr: 'फळे', pa: 'ਫਲ', ta: 'பழங்கள்', te: 'పండ్లు' } },
  { id: 'commercial', name: { en: 'Commercial crops', hi: 'नकदी फसलें', kn: 'ವಾಣಿಜ್ಯ ಬೆಳೆಗಳು', mr: 'व्यावसायिक पिके', pa: 'ਵਪਾਰਕ ਫਸਲਾਂ', ta: 'வணிகப் பயிர்கள்', te: 'వాణిజ్య పంటలు' } },
]

export const CROPS = [
  { id: 'wheat', category: 'cereals', perishable: false, unit: 'q', name: { en: 'Wheat', hi: 'गेहूँ', kn: 'ಗೋಧಿ', mr: 'गहू', pa: 'ਕਣਕ', ta: 'கோதுமை', te: 'గోధుమలు' }, msp: 2275 },
  { id: 'rice', category: 'cereals', perishable: false, unit: 'q', name: { en: 'Rice', hi: 'धान / चावल', kn: 'ಭತ್ತ / ಅಕ್ಕಿ', mr: 'तांदूळ', pa: 'ਚਾਵਲ', ta: 'அரிசி', te: 'వరి / బియ్యం' }, msp: 2300 },
  { id: 'maize', category: 'cereals', perishable: false, unit: 'q', name: { en: 'Maize', hi: 'मक्का', kn: 'ಮೆಕ್ಕೆಜೋಳ', mr: 'मका', pa: 'ਮੱਕੀ', ta: 'சோளம்', te: 'మొక్కజొన్న' }, msp: 2090 },
  { id: 'bajra', category: 'cereals', perishable: false, unit: 'q', name: { en: 'Bajra', hi: 'बाजरा', kn: 'ಸಜ್ಜೆ', mr: 'बाजरी', pa: 'ਬਾਜਰਾ', ta: 'கம்பு', te: 'సజ్జలు' }, msp: 2500 },
  { id: 'jowar', category: 'cereals', perishable: false, unit: 'q', name: { en: 'Jowar', hi: 'ज्वार', kn: 'ಜೋಳ', mr: 'ज्वारी', pa: 'ਜਵਾਰ', ta: 'சோளம் (ஜோவர்)', te: 'జొన్నలు' }, msp: 3180 },
  { id: 'moong', category: 'pulses', perishable: false, unit: 'q', name: { en: 'Moong', hi: 'मूंग', kn: 'ಹೆಸರುಕಾಳು', mr: 'मुग', pa: 'ਮੂੰਗ', ta: 'பாசிப்பயறு', te: 'పెసలు' }, msp: 8558 },
  { id: 'toor', category: 'pulses', perishable: false, unit: 'q', name: { en: 'Toor / Arhar', hi: 'तूर / अरहर', kn: 'ತೊಗರಿ ಬೇಳೆ', mr: 'तूर', pa: 'ਤੂਰ', ta: 'துவரை', te: 'కందులు' }, msp: 7000 },
  { id: 'chana', category: 'pulses', perishable: false, unit: 'q', name: { en: 'Chana', hi: 'चना', kn: 'ಕಡಲೆ', mr: 'हरभरा', pa: 'ਚਣਾ', ta: 'கொண்டைக்கடலை', te: 'శనగలు' }, msp: 5440 },
  { id: 'urad', category: 'pulses', perishable: false, unit: 'q', name: { en: 'Urad', hi: 'उड़द', kn: 'ಉದ್ದು', mr: 'उडीद', pa: 'ਮਾਹ', ta: 'உளுந்து', te: 'మినుములు' }, msp: 7400 },
  { id: 'masoor', category: 'pulses', perishable: false, unit: 'q', name: { en: 'Masoor', hi: 'मसूर', kn: 'ಮಸೂರ', mr: 'मसूर', pa: 'ਮਸੂਰ', ta: 'மிசூர் பருப்பு', te: 'మసూర పప్పు' }, msp: 6000 },
  { id: 'tomato', category: 'vegetables', perishable: true, unit: 'q', name: { en: 'Tomato', hi: 'टमाटर', kn: 'ಟೊಮ್ಯಾಟೊ', mr: 'टोमॅटो', pa: 'ਟਮਾਟਰ', ta: 'தக்காளி', te: 'టమాట' }, msp: null },
  { id: 'onion', category: 'vegetables', perishable: true, unit: 'q', name: { en: 'Onion', hi: 'प्याज', kn: 'ಈರುಳ್ಳಿ', mr: 'कांदा', pa: 'ਪਿਆਜ਼', ta: 'வெங்காயம்', te: 'ఉల్లిపాయ' }, msp: null },
  { id: 'potato', category: 'vegetables', perishable: true, unit: 'q', name: { en: 'Potato', hi: 'आलू', kn: 'ಆಲೂಗಡ್ಡೆ', mr: 'बटाटा', pa: 'ਆਲੂ', ta: 'உருளைக்கிழங்கு', te: 'బంగాళాదుంప' }, msp: null },
  { id: 'brinjal', category: 'vegetables', perishable: true, unit: 'q', name: { en: 'Brinjal', hi: 'बैंगन', kn: 'ಬದನೆಕಾಯಿ', mr: 'वांगी', pa: 'ਬੈਂਗਣ', ta: 'கத்தரிக்காய்', te: 'వంకాయ' }, msp: null },
  { id: 'okra', category: 'vegetables', perishable: true, unit: 'q', name: { en: 'Okra', hi: 'भिंडी', kn: 'ಬೆಂಡೆಕಾಯಿ', mr: 'भेंडी', pa: 'ਭਿੰਡੀ', ta: 'வெண்டைக்காய்', te: 'బెండకాయ' }, msp: null },
  { id: 'mango', category: 'fruits', perishable: true, unit: 'q', name: { en: 'Mango', hi: 'आम', kn: 'ಮಾವಿನ ಹಣ್ಣು', mr: 'आंबा', pa: 'ਅੰਬ', ta: 'மாம்பழம்', te: 'మామిడి' }, msp: null },
  { id: 'banana', category: 'fruits', perishable: true, unit: 'q', name: { en: 'Banana', hi: 'केला', kn: 'ಬಾಳೆಹಣ್ಣು', mr: 'ਕੇळी', pa: 'ਕੇਲਾ', ta: 'வாழைப்பழம்', te: 'అరటి' }, msp: null },
  { id: 'apple', category: 'fruits', perishable: true, unit: 'q', name: { en: 'Apple', hi: 'सेब', kn: 'ಸೇಬು', mr: 'सफरचंद', pa: 'ਸੇਬ', ta: 'ஆப்பிள்', te: 'యాపిల్' }, msp: null },
  { id: 'grapes', category: 'fruits', perishable: true, unit: 'q', name: { en: 'Grapes', hi: 'अंगूर', kn: 'ದ್ರಾಕ್ಷಿ', mr: 'द्राक्षे', pa: 'ਅੰਗੂਰ', ta: 'திராட்சை', te: 'ద్రాక్ష' }, msp: null },
  { id: 'cotton', category: 'commercial', perishable: false, unit: 'q', name: { en: 'Cotton', hi: 'कपास', kn: 'ಹತ್ತಿ', mr: 'कापूस', pa: 'ਕਪਾਹ', ta: 'பருத்தி', te: 'పత్తి' }, msp: 7121 },
  { id: 'sugarcane', category: 'commercial', perishable: false, unit: 'q', name: { en: 'Sugarcane', hi: 'गन्ना', kn: 'ಕಬ್ಬು', mr: 'ऊस', pa: 'ਗੰਨਾ', ta: 'கரும்பு', te: 'చెరకు' }, msp: 340 },
  { id: 'soybean', category: 'commercial', perishable: false, unit: 'q', name: { en: 'Soybean', hi: 'सोयाबीन', kn: 'ಸೋಯಾಬೀನ್', mr: 'सोयाबीन', pa: 'ਸੋਇਆਬੀਨ', ta: 'சோயாபீன்', te: 'సోయాబీన్' }, msp: 4892 },
  { id: 'turmeric', category: 'commercial', perishable: false, unit: 'q', name: { en: 'Turmeric', hi: 'हल्दी', kn: 'ಅರಿಶಿನ', mr: 'हळद', pa: 'ਹਲਦੀ', ta: 'மஞ்சள்', te: 'పసుపు' }, msp: null },
  { id: 'groundnut', category: 'commercial', perishable: false, unit: 'q', name: { en: 'Groundnut', hi: 'मूंगफली', kn: 'ಕಡಲೆಕಾಯಿ / ನೆಲಗಡಲೆ', mr: 'शेंगदाणा', pa: 'ਮੂੰਗਫਲੀ', ta: 'நிலக்கடலை', te: 'వేరుశనగ' }, msp: 6377 },
  { id: 'mustard', category: 'commercial', perishable: false, unit: 'q', name: { en: 'Mustard', hi: 'सरसों', kn: 'ಸಾಸಿವೆ', mr: 'मोहरी', pa: 'ਸਰੋਂ', ta: 'கடுகு', te: 'ఆవాలు' }, msp: 5650 },
]

export const KARNATAKA_DISTRICTS = [
  { id: 'bagalkote', name: { en: 'Bagalkote', kn: 'ಬಾಗಲಕೋಟೆ' }, lat: 16.18, lng: 75.66 },
  { id: 'ballari', name: { en: 'Ballari', kn: 'ಬಳ್ಳಾರಿ' }, lat: 15.14, lng: 76.92 },
  { id: 'belagavi', name: { en: 'Belagavi', kn: 'ಬೆಳಗಾವಿ' }, lat: 15.85, lng: 74.50 },
  { id: 'bengaluru_rural', name: { en: 'Bengaluru Rural', kn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ' }, lat: 13.23, lng: 77.56 },
  { id: 'bengaluru_urban', name: { en: 'Bengaluru Urban', kn: 'ಬೆಂಗಳೂರು ನಗರ' }, lat: 12.97, lng: 77.59 },
  { id: 'bidar', name: { en: 'Bidar', kn: 'ಬೀದರ್' }, lat: 17.91, lng: 77.52 },
  { id: 'chamarajanagara', name: { en: 'Chamarajanagara', kn: 'ಚಾಮರಾಜನಗರ' }, lat: 11.92, lng: 76.94 },
  { id: 'chikkaballapura', name: { en: 'Chikkaballapura', kn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ' }, lat: 13.43, lng: 77.73 },
  { id: 'chikkamagaluru', name: { en: 'Chikkamagaluru', kn: 'ಚಿಕ್ಕಮಗಳೂರು' }, lat: 13.32, lng: 75.77 },
  { id: 'chitradurga', name: { en: 'Chitradurga', kn: 'ಚಿತ್ರದುರ್ಗ' }, lat: 14.22, lng: 76.40 },
  { id: 'dakshina_kannada', name: { en: 'Dakshina Kannada', kn: 'ದಕ್ಷಿಣ ಕನ್ನಡ' }, lat: 12.87, lng: 74.88 },
  { id: 'davanagere', name: { en: 'Davanagere', kn: 'ದಾವಣಗೆರೆ' }, lat: 14.46, lng: 75.92 },
  { id: 'dharwad', name: { en: 'Dharwad', kn: 'ಧಾರವಾಡ' }, lat: 15.46, lng: 75.01 },
  { id: 'gadag', name: { en: 'Gadag', kn: 'ಗದಗ' }, lat: 15.43, lng: 75.63 },
  { id: 'hassan', name: { en: 'Hassan', kn: 'ಹಾಸನ' }, lat: 13.01, lng: 76.10 },
  { id: 'haveri', name: { en: 'Haveri', kn: 'ಹಾವೇರಿ' }, lat: 14.80, lng: 75.40 },
  { id: 'kalaburagi', name: { en: 'Kalaburagi', kn: 'ಕಲಬುರಗಿ' }, lat: 17.33, lng: 76.83 },
  { id: 'kodagu', name: { en: 'Kodagu', kn: 'ಕೊಡಗು' }, lat: 12.42, lng: 75.74 },
  { id: 'kolar', name: { en: 'Kolar', kn: 'ಕೋಲಾರ' }, lat: 13.13, lng: 78.13 },
  { id: 'koppal', name: { en: 'Koppal', kn: 'ಕೊಪ್ಪಳ' }, lat: 15.35, lng: 76.15 },
  { id: 'mandya', name: { en: 'Mandya', kn: 'ಮಂಡ್ಯ' }, lat: 12.52, lng: 76.90 },
  { id: 'mysuru', name: { en: 'Mysuru', kn: 'ಮೈಸೂರು' }, lat: 12.30, lng: 76.65 },
  { id: 'raichur', name: { en: 'Raichur', kn: 'ರಾಯಚೂರು' }, lat: 16.20, lng: 77.36 },
  { id: 'ramanagara', name: { en: 'Ramanagara', kn: 'ರಾಮನಗರ' }, lat: 12.72, lng: 77.28 },
  { id: 'shivamogga', name: { en: 'Shivamogga', kn: 'ಶಿವಮೊಗ್ಗ' }, lat: 13.93, lng: 75.57 },
  { id: 'tumakuru', name: { en: 'Tumakuru', kn: 'ತುಮಕೂರು' }, lat: 13.34, lng: 77.10 },
  { id: 'udupi', name: { en: 'Udupi', kn: 'ಉಡುಪಿ' }, lat: 13.34, lng: 74.74 },
  { id: 'uttara_kannada', name: { en: 'Uttara Kannada', kn: 'ಉತ್ತರ ಕನ್ನಡ' }, lat: 14.80, lng: 74.13 },
  { id: 'vijayanagara', name: { en: 'Vijayanagara', kn: 'ವಿಜಯನಗರ' }, lat: 15.27, lng: 76.39 },
  { id: 'vijayapura', name: { en: 'Vijayapura', kn: 'ವಿಜಯಪುರ' }, lat: 16.83, lng: 75.71 },
  { id: 'yadgir', name: { en: 'Yadgir', kn: 'ಯಾದಗಿರಿ' }, lat: 16.76, lng: 77.14 },
]

export const STATES = [
  {
    id: 'KA',
    name: { en: 'Karnataka', hi: 'कर्नाटक', kn: 'ಕರ್ನಾಟಕ', mr: 'कर्नाटक', pa: 'ਕਰਨਾਟਕ', ta: 'கர்நாடகா', te: 'కర్ణాటక' },
    districts: KARNATAKA_DISTRICTS,
  },
  {
    id: 'HR',
    name: { en: 'Haryana', hi: 'हरियाणा', kn: 'ಹರಿಯಾಣ', mr: 'हरियाणा', pa: 'ਹਰਿਆਣਾ', ta: 'ஹரியானா', te: 'హర్యానా' },
    districts: [
      { id: 'karnal', name: { en: 'Karnal', hi: 'करनाल', kn: 'ಕರ್ನಾಲ್', mr: 'करनाल', pa: 'ਕਰਨਾਲ', ta: 'கர்னால்', te: 'కర్నాల్' }, lat: 29.69, lng: 76.99 },
      { id: 'hisar', name: { en: 'Hisar', hi: 'हिसार', kn: 'ಹಿಸಾರ್', mr: 'हिसार', pa: 'ਹਿਸਾਰ', ta: 'ஹிசார்', te: 'హిసార్' }, lat: 29.15, lng: 75.72 },
      { id: 'ambala', name: { en: 'Ambala', hi: 'अंबाला', kn: 'ಅಂಬಾಲಾ', mr: 'अंबाला', pa: 'ਅੰਬਾਲਾ', ta: 'அம்பாலா', te: 'ಅಂಬాలా' }, lat: 30.38, lng: 76.78 },
      { id: 'panipat', name: { en: 'Panipat', hi: 'पानीपत', kn: 'ಪಾಣಿಪತ್', mr: 'पानीपत', pa: 'ਪਾਨੀਪਤ', ta: 'பானிபத்', te: 'పానిపట్' }, lat: 29.39, lng: 76.97 },
    ],
  },
  {
    id: 'PB',
    name: { en: 'Punjab', hi: 'पंजाब', kn: 'ಪಂಜಾಬ್', mr: 'पंजाब', pa: 'ਪੰਜਾਬ', ta: 'பஞ்சாப்', te: 'పంజాబ్' },
    districts: [
      { id: 'ludhiana', name: { en: 'Ludhiana', hi: 'लुधियाना', kn: 'ಲುಧಿಯಾನ', mr: 'लुधियाना', pa: 'ਲੁਧਿਆਣਾ', ta: 'லுதியானா', te: 'లుధియానా' }, lat: 30.9, lng: 75.85 },
      { id: 'amritsar', name: { en: 'Amritsar', hi: 'अमृतसर', kn: 'ಅಮೃತಸರ', mr: 'अमृतसर', pa: 'ਅੰਮ੍ਰਿਤਸਰ', ta: 'அமிர்தசரஸ்', te: 'అమృత్‌సర్' }, lat: 31.63, lng: 74.87 },
      { id: 'bathinda', name: { en: 'Bathinda', hi: 'बठिंडा', kn: 'ಬಟಿಂಡಾ', mr: 'बठिंडा', pa: 'ਬਠਿੰਡਾ', ta: 'பதிண்டா', te: 'భటిండా' }, lat: 30.21, lng: 74.95 },
      { id: 'patiala', name: { en: 'Patiala', hi: 'पटियाला', kn: 'ಪಟಿಯಾಲಾ', mr: 'पटियाला', pa: 'ਪਟਿਆਲਾ', ta: 'படியாலா', te: 'పాటియాలా' }, lat: 30.34, lng: 76.38 },
    ],
  },
  {
    id: 'MH',
    name: { en: 'Maharashtra', hi: 'महाराष्ट्र', kn: 'ಮಹಾರಾಷ್ಟ್ರ', mr: 'महाराष्ट्र', pa: 'ਮਹਾਰਾਸ਼ਟਰ', ta: 'மகாராஷ்டிரா', te: 'మహారాష్ట్ర' },
    districts: [
      { id: 'nashik', name: { en: 'Nashik', hi: 'नासिक', kn: 'ನಾಸಿಕ್', mr: 'नाशिक', pa: 'ਨਾਸਿਕ', ta: 'நாசிக்', te: 'నాసిಕ್' }, lat: 19.99, lng: 73.79 },
      { id: 'pune', name: { en: 'Pune', hi: 'पुणे', kn: 'ಪುಣೆ', mr: 'पुणे', pa: 'ਪੁਣੇ', ta: 'புனே', te: 'పూణే' }, lat: 18.52, lng: 73.86 },
      { id: 'nagpur', name: { en: 'Nagpur', hi: 'नागपुर', kn: 'ನಾಗಪುರ', mr: 'नागपूर', pa: 'ਨਾਗਪੁਰ', ta: 'நாக்பூர்', te: 'నాగపూర్' }, lat: 21.15, lng: 79.09 },
      { id: 'ahmednagar', name: { en: 'Ahmednagar', hi: 'अहमदनगर', kn: 'ಅಹಮದ್‌ನಗರ', mr: 'अहमदनगर', pa: 'ਅਹਿਮਦਨਗਰ', ta: 'அகமத்நகர்', te: 'ಅಹ್ಮದ್‌ನಗರ್' }, lat: 19.09, lng: 74.74 },
    ],
  },
]

export const MANDIS = [
  { id: 'karnal', name: 'Karnal APMC', district: 'karnal', state: 'HR', lat: 29.69, lng: 76.99, kmFromDemo: 8 },
  { id: 'hisar', name: 'Hisar Grain Mandi', district: 'hisar', state: 'HR', lat: 29.15, lng: 75.72, kmFromDemo: 142 },
  { id: 'ambala', name: 'Ambala Cantt Mandi', district: 'ambala', state: 'HR', lat: 30.38, lng: 76.78, kmFromDemo: 86 },
  { id: 'ludhiana', name: 'Ludhiana Grain Market', district: 'ludhiana', state: 'PB', lat: 30.9, lng: 75.85, kmFromDemo: 128 },
  { id: 'amritsar', name: 'Amritsar Mandi', district: 'amritsar', state: 'PB', lat: 31.63, lng: 74.87, kmFromDemo: 228 },
  { id: 'bathinda', name: 'Bathinda Mandi', district: 'bathinda', state: 'PB', lat: 30.21, lng: 74.95, kmFromDemo: 210 },
  { id: 'nashik', name: 'Nashik APMC', district: 'nashik', state: 'MH', lat: 19.99, lng: 73.79, kmFromDemo: 1180 },
  { id: 'pune', name: 'Pune Market Yard', district: 'pune', state: 'MH', lat: 18.52, lng: 73.86, kmFromDemo: 1320 },
  { id: 'lasalgaon', name: 'Lasalgaon Onion Mandi', district: 'nashik', state: 'MH', lat: 20.15, lng: 74.23, kmFromDemo: 1210 },
  { id: 'nagpur', name: 'Nagpur Orange City Mandi', district: 'nagpur', state: 'MH', lat: 21.15, lng: 79.09, kmFromDemo: 980 },
  // Karnataka Mandis
  { id: 'bengaluru_apmc', name: 'Yeshwanthpur APMC (Bengaluru)', district: 'bengaluru_urban', state: 'KA', lat: 13.02, lng: 77.54, kmFromDemo: 18 },
  { id: 'mysuru_apmc', name: 'Bandipalya APMC (Mysuru)', district: 'mysuru', state: 'KA', lat: 12.28, lng: 76.67, kmFromDemo: 145 },
  { id: 'belagavi_apmc', name: 'Belagavi APMC Market', district: 'belagavi', state: 'KA', lat: 15.86, lng: 74.51, kmFromDemo: 505 },
  { id: 'dharwad_apmc', name: 'Amargol APMC (Hubballi-Dharwad)', district: 'dharwad', state: 'KA', lat: 15.39, lng: 75.09, kmFromDemo: 410 },
  { id: 'kalaburagi_apmc', name: 'Nehru Gunj APMC (Kalaburagi)', district: 'kalaburagi', state: 'KA', lat: 17.34, lng: 76.84, kmFromDemo: 580 },
  { id: 'shivamogga_apmc', name: 'Shivamogga APMC', district: 'shivamogga', state: 'KA', lat: 13.92, lng: 75.56, kmFromDemo: 300 },
]

export const VEHICLE_TYPES = ['Tempo', 'Mini truck', 'Truck', 'Tractor-trolley', 'Cold-chain vehicle']

export function locName(item, lang) {
  if (!item) return ''
  if (typeof item === 'string') return item
  return item[lang] || item.en
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id)
}
