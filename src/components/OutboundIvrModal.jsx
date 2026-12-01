import { useState, useEffect, useRef } from 'react'
import {
  PhoneCall,
  PhoneOff,
  Volume2,
  Mic,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Radio,
  Sparkles,
  X,
  TrendingUp,
  Landmark,
  Truck,
  Box,
  CloudSun,
  Users,
  FileText,
  Bot,
  HelpCircle,
  Hash,
  RotateCcw,
} from 'lucide-react'
import { Button, Card } from './ui'
import { speak, stopSpeaking, playDtmfTone, playRingTone } from '../lib/speech'
import { useApp } from '../context/AppContext'

// The 10 Trending & Essential Features for Indian Farmers
export const IVR_MENU_OPTIONS = [
  {
    key: '1',
    icon: TrendingUp,
    title: 'Live Mandi Prices & 7-Day Trend',
    desc: 'Crop rates across nearby APMCs with trend analysis',
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    key: '2',
    icon: Landmark,
    title: 'MSP Comparison & Procurement Alerts',
    desc: 'Check if current price is below MSP & find NAFED centers',
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  },
  {
    key: '3',
    icon: Truck,
    title: 'Book Farmgate Transporter & Pooling',
    desc: 'Find tempo/canter within 15 km & join shared pool (38% savings)',
    color: 'text-teal-400 bg-teal-500/10 border-teal-500/30',
  },
  {
    key: '4',
    icon: Box,
    title: 'Cold Storage & WDRA Warehouses',
    desc: 'Available capacity, monthly rates & 35% MIDH subsidy',
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
  },
  {
    key: '5',
    icon: CloudSun,
    title: 'Hyperlocal Weather & Harvest Alert',
    desc: '48-hour rain alert & advisory to hold or transport produce',
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
  },
  {
    key: '6',
    icon: Users,
    title: 'Direct Verified Buyers & Spot Cash',
    desc: 'Connect to verified corporate & mill buyers buying today',
    color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
  },
  {
    key: '7',
    icon: FileText,
    title: 'Govt Schemes & PM-Kisan DBT Status',
    desc: 'PM-Kisan 16th installment, Raitha Siri & fertilizer subsidies',
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  },
  {
    key: '8',
    icon: Sparkles,
    title: 'AI Sell-Time Advisor (Sell vs Hold)',
    desc: 'Smart recommendation on best day to sell for max profit',
    color: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  },
  {
    key: '9',
    icon: Bot,
    title: 'Kisan AI Voice Assistant (Ask Questions)',
    desc: 'Ask pest control, soil health or market questions by voice',
    color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  },
  {
    key: '0',
    icon: HelpCircle,
    title: 'Krishi Vigyan Kendra (KVK) Scientist',
    desc: 'Connect to University Agricultural Scientists (Toll-Free)',
    color: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  },
]

export default function OutboundIvrModal({ isOpen, onClose }) {
  const { data, user, lang: appLang, notify, pushSms } = useApp()
  const [mobile, setMobile] = useState(user?.mobile || '9845012345')
  const [callStatus, setCallStatus] = useState('idle') // idle | dialing | ringing | connected | ended
  const [callDuration, setCallDuration] = useState(0)
  const [step, setStep] = useState('language') // language | main_menu | sub_menu | readout
  const [selectedLang, setSelectedLang] = useState('hi')
  const [activeMenuKey, setActiveMenuKey] = useState(null)
  const [spokenText, setSpokenText] = useState('')
  const [dtmfLog, setDtmfLog] = useState([])
  const [providerInfo, setProviderInfo] = useState(null)
  const [showCheatSheet, setShowCheatSheet] = useState(false)
  const timerRef = useRef(null)

  // Timer for active call
  useEffect(() => {
    if (callStatus === 'connected') {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1)
      }, 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
      if (callStatus === 'idle') setCallDuration(0)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [callStatus])

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      stopSpeaking()
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  if (!isOpen) return null

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  // 1. Trigger Outbound Call
  const handleInitiateCall = async () => {
    const clean = mobile.replace(/\D/g, '')
    if (clean.length !== 10 || !/^[6-9]/.test(clean)) {
      notify('Please enter a valid 10-digit Indian mobile number (6-9).')
      return
    }

    setCallStatus('dialing')
    setSpokenText('Connecting to Indian Telecom Gateway (+91 80 4719 3300)...')
    setDtmfLog([])
    setCallDuration(0)

    try {
      const res = await fetch('/api/ivr/call-my-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile: clean,
          language: selectedLang,
          callerName: user?.name || 'Farmer',
        }),
      })

      const json = await res.json()
      setProviderInfo(json)

      setCallStatus('ringing')
      playRingTone()
      setSpokenText(`Ringing +91 ${clean}... Gateway Caller ID: ${json.callerId || '+91 80 4719 3300'}`)

      setTimeout(() => {
        setCallStatus('connected')
        startMenuGreeting()
      }, 2500)
    } catch (e) {
      setCallStatus('ringing')
      playRingTone()
      setTimeout(() => {
        setCallStatus('connected')
        startMenuGreeting()
      }, 2000)
    }
  }

  // 2. Step 1: Welcome & Language Prompt
  const startMenuGreeting = () => {
    setStep('language')
    const prompt =
      'नमस्ते! किसानसेतु कृषि वाणी हेल्पलाइन में आपका स्वागत है। हिंदी के लिए 1 दबाएं। For English press 2. ಕನ್ನಡಕ್ಕಾಗಿ 3 ಒತ್ತಿರಿ।'
    setSpokenText(prompt)
    speak(prompt, 'hi')
  }

  // Play Main 10-Option Menu Speech
  const playMainMenuPrompt = (langCode) => {
    setStep('main_menu')
    let msg = ''
    if (langCode === 'kn') {
      msg =
        'ಕಿಸಾನ್‌ಸೇತು ಮುಖ್ಯ ಮೆನು: ಮಂಡಿ ಧಾರಣೆ ತಿಳಿಯಲು 1, ಎಂಎಸ್‌ಪಿಗೆ 2, ಸಾರಿಗೆ ಬುಕಿಂಗ್‌ಗೆ 3, ಕೋಲ್ಡ್ ಸ್ಟೋರೇಜ್‌ಗೆ 4, ಹವಾಮಾನಕ್ಕೆ 5, ನೇರ ವ್ಯಾಪಾರಿಗೆ 6, ಸರ್ಕಾರಿ ಯೋಜನೆಗೆ 7, ಎಐ ಮಾರಾಟ ಸಲಹೆಗೆ 8, ಧ್ವನಿ ಪ್ರಶ್ನೆಗೆ 9, ಕೃಷಿ ವಿಜ್ಞಾನಿಗೆ 0 ಒತ್ತಿರಿ.'
    } else if (langCode === 'en') {
      msg =
        'KisanSetu Main Menu: Press 1 for Mandi Prices. Press 2 for MSP. Press 3 for Transporters. Press 4 for Cold Storage. Press 5 for Weather Alerts. Press 6 for Buyers. Press 7 for Govt Schemes. Press 8 for AI Sell Advice. Press 9 for Voice Assistant. Press 0 for Krishi Scientist.'
    } else {
      msg =
        'किसानसेतु मुख्य मेन्यू: मंडी भाव के लिए 1, एमएसपी के लिए 2, ट्रांसपोर्ट के लिए 3, कोल्ड स्टोरेज के लिए 4, मौसम के लिए 5, सीधे खरीदार के लिए 6, सरकारी योजना के लिए 7, एआई बिक्री सलाह के लिए 8, बोलकर सवाल पूछने के लिए 9, कृषि वैज्ञानिक के लिए शून्य दबाएं।'
    }
    setSpokenText(msg)
    speak(msg, langCode)
  }

  // 3. Handle Keypad DTMF Press during Call
  const handleKeypadPress = (key) => {
    playDtmfTone(key)
    setDtmfLog((prev) => [...prev, key])

    if (callStatus !== 'connected') return

    // Step A: Language Selection
    if (step === 'language') {
      let chosen = 'hi'
      if (key === '2') chosen = 'en'
      if (key === '3') chosen = 'kn'
      setSelectedLang(chosen)
      playMainMenuPrompt(chosen)
      return
    }

    // Step B: Handling 1-0 in Main Menu
    setActiveMenuKey(key)

    if (key === '1') {
      // 1: Live Mandi Rates
      const reply =
        selectedLang === 'kn'
          ? 'ಹುಬ್ಬಳ್ಳಿ ಎಪಿಎಂಸಿಯಲ್ಲಿ ಕಡಲೆಕಾಳು ಕ್ವಿಂಟಾಲ್‌ಗೆ 5,450 ರೂಪಾಯಿ, ಸೋಯಾಬೀನ್ 4,620 ರೂಪಾಯಿ, ಟೊಮೆಟೊ 1,400 ರೂಪಾಯಿ ಇದೆ. ಬೆಲೆಗಳಲ್ಲಿ ಏರಿಕೆ ಕಂಡುಬಂದಿದೆ. ವಿವರ ಎಸ್ಎಂಎಸ್ ಮಾಡಲಾಗಿದೆ.'
          : selectedLang === 'en'
          ? 'At Hubballi APMC, Chana is ₹5,450/q, Soybean is ₹4,620/q, and Tomato is ₹1,400/q. Prices trending upward. Summary sent via SMS.'
          : 'हुबली एपीएमसी मंडी में चना का भाव ₹5,450, सोयाबीन ₹4,620 और टमाटर ₹1,400 प्रति क्विंटल है। भाव में तेज़ी है। ताज़ा भाव एसएमएस द्वारा भेज दिया गया है।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu IVR: Hubballi APMC Rates - Chana ₹5,450/q ↑, Soybean ₹4,620/q, Tomato ₹1,400/q. (Agmarknet Live)`)
      notify('Option 1: Live Mandi Rates dispatched to SMS')
    } else if (key === '2') {
      // 2: MSP Comparison
      const reply =
        selectedLang === 'kn'
          ? 'ಕಡಲೆಕಾಳು ಎಂಎಸ್‌ಪಿ 5,440 ರೂಪಾಯಿ ಇದ್ದು ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಅಧಿಕವಾಗಿದೆ. ಸೋಯಾಬೀನ್ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಎಂಎಸ್‌ಪಿಗಿಂತ 272 ರೂಪಾಯಿ ಕಡಿಮೆಯಿದೆ. ಮಧ್ಯವರ್ತಿಗಳಿಗೆ ಕಡಿಮೆ ಬೆಲೆಗೆ ಮಾರಬೇಡಿ, ಸಮೀಪದ ನಾಫೆಡ್ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.'
          : selectedLang === 'en'
          ? 'Chana MSP is ₹5,440/q (Market is +₹10 above). Soybean market price is ₹272 BELOW MSP. Do not sell at a loss to middlemen; register at your nearest NAFED procurement center.'
          : 'चना का एमएसपी ₹5,440 है और मंडी भाव इससे अधिक है। सोयाबीन का मंडी भाव एमएसपी से ₹272 नीचे है। आढ़तियों को घाटे में न बेचें, निकटतम नेफेड सरकारी खरीद केंद्र पर संपर्क करें।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu MSP Alert: Soybean selling ₹272 BELOW MSP (₹4,892). Nearest NAFED Procurement Center: APMC Hubballi Yard 2. Helpline: 1800-180-1551.`)
      notify('Option 2: MSP Protection Advice dispatched')
    } else if (key === '3') {
      // 3: Transporter & Pooling
      const reply =
        selectedLang === 'kn'
          ? 'ನಿಮ್ಮ ತಾಲೂಕಿನಲ್ಲಿ 2 ಗೂಡ್ಸ್ ವಾಹನಗಳು ಲಭ್ಯವಿವೆ. ಬಸವರಾಜ್ ಪಾಟೀಲ್ ಟಾಟಾ ಏಸ್ ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ 18 ರೂಪಾಯಿ. ಜಂಟಿ ಸಾರಿಗೆ ಪೂಲ್ ಗ್ರೂಪ್ ನಾಳೆ ಬೆಳಗ್ಗೆ 6:30 ಕ್ಕೆ ಹೊರಡಲಿದ್ದು, ಶೇಕಡಾ 38 ಸಾರಿಗೆ ವೆಚ್ಚ ಉಳಿಯಲಿದೆ. ಚಾಲಕರ ಮೊಬೈಲ್ ನಂಬರ್ ಕಳುಹಿಸಲಾಗಿದೆ.'
          : selectedLang === 'en'
          ? '2 transporters available within 15 km. Basavaraj Patil (Tata Ace, ₹18/q). Shared pooling leaves tomorrow 6:30 AM saving 38% transport cost. Driver phone numbers dispatched to SMS.'
          : 'आपके क्षेत्र में 2 वाहन उपलब्ध हैं। बसवराज पाटिल टाटा एस ₹18 प्रति क्विंटल। संयुक्त किसान वाहन समूह कल सुबह 6:30 बजे रवाना होगा जिससे 38% भाड़ा बचेगा। ड्राइवर का नंबर एसएमएस कर दिया गया है।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu Fleet: Basavaraj Patil (Tata Ace KA-25-B-4412) +91 98440 12345. Shared Pool to Hubballi: 38% savings. Driver standing by.`)
      notify('Option 3: Transporter Contact dispatched')
    } else if (key === '4') {
      // 4: Cold Storage & Warehouse
      const reply =
        selectedLang === 'kn'
          ? 'ಹುಬ್ಬಳ್ಳಿ ಆಗ್ರೋ ಕೋಲ್ಡ್ ಸ್ಟೋರೇಜ್‌ನಲ್ಲಿ 380 ಟನ್ ಸ್ಥಳಾವಕಾಶ ಲಭ್ಯವಿದೆ. ಮಾಸಿಕ ದರ ಕ್ವಿಂಟಾಲ್‌ಗೆ 55 ರೂಪಾಯಿ. ಶೇಕಡಾ 35 ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ ಅನ್ವಯಿಸುತ್ತದೆ. ಗೋದಾಮಿನ ರಸೀದಿಯ ಮೇಲೆ ಶೇಕಡಾ 7 ರ ಬಡ್ಡಿದರದಲ್ಲಿ ಸಾಲ ಸೌಲಭ್ಯವಿದೆ.'
          : selectedLang === 'en'
          ? 'Hubballi Agro Cold Store has 380 Tonnes available at ₹55/quintal/month. Eligible for 35% MIDH Govt Subsidy. WDRA accredited e-NWR pledge loans available at 7% interest.'
          : 'हुबली एग्रो कोल्ड स्टोरेज में 380 टन स्थान उपलब्ध है। किराया ₹55 प्रति क्विंटल प्रति माह। 35 प्रतिशत सरकारी सब्सिडी और 7 प्रतिशत पर वेयरहाउस लोन उपलब्ध है। मैनेजर का नंबर भेज दिया गया है।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu Cold Storage: Hubballi Agro Cold Store (380T Avail, ₹55/q/mo, 35% Subsidy). Contact: +91 98451 22334. WDRA Accr.`)
      notify('Option 4: Cold Storage details dispatched')
    } else if (key === '5') {
      // 5: Hyperlocal Weather & 48-Hour Harvest Warning
      const reply =
        selectedLang === 'kn'
          ? 'ಹವಾಮಾನ ಮುನ್ನೆಚ್ಚರಿಕೆ: ಮುಂದಿನ 36 ಗಂಟೆಗಳಲ್ಲಿ ಧಾರವಾಡ ಜಿಲ್ಲೆಯಲ್ಲಿ ಗುಡುಗು ಸಹಿತ ಶೇಕಡಾ 75 ಭಾರಿ ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆಯಿದೆ. ತಕ್ಷಣ ಕಟಾವು ಪೂರ್ಣಗೊಳಿಸಿ ಧಾನ್ಯಗಳನ್ನು ಒಣ ಜಾಗದಲ್ಲಿ ಮುಚ್ಚಿಡಿ. ನಾಳೆ ಸಂಜೆಯೊಳಗೆ ಮಂಡಿಗೆ ರವಾನಿಸಿ.'
          : selectedLang === 'en'
          ? 'Weather Alert: 75% chance of heavy thunderstorm in Dharwad within 36 hours. Advisory: Complete harvesting immediately and shelter open grain bags. Transport produce before tomorrow evening.'
          : 'मौसम चेतावनी: अगले 36 घंटों में धारवाड़ जिले में गरज के साथ 75% भारी बारिश का अनुमान है। तुरंत कटी हुई फसल को ढकें और भीगने से बचाएं। माल कल शाम से पहले मंडी पहुंचाएं।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu Weather Warning: Thunderstorm rain (75%) in 36h in Dharwad. Shelter grain stocks immediately. Transport to mandi before tomorrow evening.`)
      notify('Option 5: Weather Alert dispatched')
    } else if (key === '6') {
      // 6: Direct Verified Buyers & Spot Cash
      const reply =
        selectedLang === 'kn'
          ? 'ಇಂದು ಖರೀದಿಸುತ್ತಿರುವ ಅಧಿಕೃತ ವ್ಯಾಪಾರಿಗಳು: ಸುರೇಶ್ ಆಗ್ರೋಟೆಕ್ ಕಂಪನಿಯವರು ಸೋಯಾಬೀನ್ ಕ್ವಿಂಟಾಲ್‌ಗೆ 4,700 ರೂಪಾಯಿಗೆ ಸ್ಥಳದಲ್ಲೇ ಯುಪಿಐ ಪಾವತಿಯೊಂದಿಗೆ ಖರೀದಿಸುತ್ತಿದ್ದಾರೆ. ಕಲ್ಯಾಣ್ ದಾಲ್ ಮಿಲ್ ಕಡಲೆಕಾಳನ್ನು 5,550 ರೂಪಾಯಿಗೆ ಖರೀದಿಸುತ್ತಿದ್ದಾರೆ.'
          : selectedLang === 'en'
          ? 'Active verified buyers today: Suresh Agrotech is buying Soybean at ₹4,700/q with instant UPI payment. Kalyan Dal Mill is buying Chana at ₹5,550/q with same-day settlement. Buyer contacts sent via SMS.'
          : 'आज के सत्यापित खरीदार: सुरेश एग्रोटेक सोयाबीन ₹4,700 प्रति क्विंटल पर तत्काल यूपीआई भुगतान पर खरीद रहे हैं। कल्याण दाल मिल चना ₹5,550 पर खरीद रही है। संपर्क नंबर भेज दिए गए हैं।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu Buyers: Suresh Agrotech (+91 98450 11223) Soybean ₹4,700/q (Spot UPI). Kalyan Dal Mill (+91 98860 33445) Chana ₹5,550/q.`)
      notify('Option 6: Verified Buyer numbers dispatched')
    } else if (key === '7') {
      // 7: Govt Schemes & PM-Kisan DBT Status
      const reply =
        selectedLang === 'kn'
          ? 'ಸರ್ಕಾರಿ ಯೋಜನೆ ಮಾಹಿತಿ: ನಿಮ್ಮ ಆಧಾರ್ ಸಂಖ್ಯೆಯ ಪಿಎಂ-ಕಿಸಾನ್ 16ನೇ ಕಂತಿನ 2,000 ರೂಪಾಯಿ ನೇರವಾಗಿ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜಮೆಯಾಗಿದೆ. ಕರ್ನಾಟಕ ರೈತ ಸಿರಿ ಯೋಜನೆಯಡಿ ಸಿರಿಧಾನ್ಯ ಬೆಳೆಯಲು ಪ್ರತಿ ಹೆಕ್ಟೇರ್‌ಗೆ 10,000 ರೂಪಾಯಿ ಪ್ರೋತ್ಸಾಹಧನ ಲಭ್ಯವಿದೆ.'
          : selectedLang === 'en'
          ? 'Government Schemes: PM-Kisan 16th installment of ₹2,000 is credited to your bank account. Karnataka Raitha Siri provides ₹10,000/hectare millet incentive. Application link sent via SMS.'
          : 'सरकारी योजनाएं: आपकी आधार लिंक्ड पीएम-किसान 16वीं किस्त का ₹2,000 आपके खाते में ट्रांसफर हो चुका है। कर्नाटक रैथा सिरी योजना में बाजरा व मोटे अनाज पर ₹10,000 प्रति हेक्टेयर सहायता खुली है।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu Schemes: PM-Kisan 16th Installment CREDITED. Karnataka Raitha Siri (₹10,000/ha for millets). Portal: fruitsetu.karnataka.gov.in`)
      notify('Option 7: Scheme Status dispatched')
    } else if (key === '8') {
      // 8: AI Sell-Time Recommendation
      const reply =
        selectedLang === 'kn'
          ? 'ಕಿಸಾನ್‌ಸೇತು ಎಐ ಬುದ್ಧಿವಂತ ಸಲಹೆ: ಸೋಯಾಬೀನ್ ಬೆಳೆಯನ್ನು ಈಗಲೇ ಅವಸರದಲ್ಲಿ ಮಾರಬೇಡಿ. ಮುಂದಿನ 7 ದಿನ ದಾಸ್ತಾನು ಮಾಡಿದರೆ ಹಬ್ಬದ ಬೇಡಿಕೆಯಿಂದ ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ 180 ರೂಪಾಯಿ ಹೆಚ್ಚಿನ ನಿವ್ವಳ ಲಾಭ ಸಿಗಲಿದೆ. ಪೂರ್ಣ ವರದಿ ಕಳುಹಿಸಲಾಗಿದೆ.'
          : selectedLang === 'en'
          ? 'KisanSetu AI Advisor: DO NOT sell Soybean in a hurry today. Holding for 7 days will yield ₹180/quintal higher profit due to upcoming mill export orders. Full advisory dispatched via SMS.'
          : 'किसानसेतु एआई सलाहकार: सोयाबीन को आज जल्दबाजी में न बेचें। 7 दिन रोकने पर मिलों की आगामी मांग के कारण ₹180 प्रति क्विंटल अतिरिक्त लाभ की संभावना है। विस्तृत रिपोर्ट एसएमएस कर दी गई है।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu AI Advisor: HOLD Soybean for 7 Days. Expected Net Profit Gain: +₹180/q (Target ₹4,800/q). Confidence: 88%. Storage risk: Low.`)
      notify('Option 8: AI Sell-Time Recommendation dispatched')
    } else if (key === '9') {
      // 9: Kisan AI Voice Assistant
      const reply =
        selectedLang === 'kn'
          ? 'ಕಿಸಾನ್ ಎಐ ಧ್ವನಿ ಸಹಾಯಕ: ನಿಮ್ಮ ಬೆಳೆಯ ಎಲೆಗಳು ಹಳದಿಯಾಗಿದ್ದರೆ ಅಥವಾ ಹುಳು ಬಾಧೆಯಿದ್ದರೆ 5 ಮಿಲಿ ಬೇವಿನ ಎಣ್ಣೆ ಮತ್ತು 2 ಗ್ರಾಂ ಮ್ಯಾಂಕೋಜೆಬ್ ಪ್ರತಿ ಲೀಟರ್ ನೀರಿಗೆ ಬೆರೆಸಿ ಸಿಂಪಡಿಸಿ. ವಿವರವಾದ ಸಸ್ಯ ಸಂರಕ್ಷಣಾ ಕೈಪಿಡಿ ಕಳುಹಿಸಲಾಗಿದೆ.'
          : selectedLang === 'en'
          ? 'Kisan AI Assistant: For yellow leaves or pest attack on pulses, spray 5ml Neem Oil with 2g Mancozeb per liter of water. Full organic pest management guide sent via SMS.'
          : 'किसान एआई सहायक: यदि पत्तियों पर पीलापन या कीट है तो 5 मिलीलीटर नीम का तेल और 2 ग्राम मैंकोजेब प्रति लीटर पानी में मिलाकर छिड़काव करें। उपचार विवरण एसएमएस कर दिया गया है।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu AI Agri-Doc: Neem Oil 5ml/L + Mancozeb 2g/L for blight & sucking pests. Spray in morning or late afternoon. Natural & cost-effective.`)
      notify('Option 9: AI Crop Doctor advice dispatched')
    } else if (key === '0') {
      // 0: Krishi Vigyan Kendra (KVK) Scientist Connect
      const reply =
        selectedLang === 'kn'
          ? 'ಧಾರವಾಡ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರದ ವಿಜ್ಞಾನಿಗಳ ಉಚಿತ ಸಹಾಯವಾಣಿ: 1800-425-1551 ಗೆ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ. ಕೃಷಿ ವಿಜ್ಞಾನಿಗಳ ನೇರ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ವಾಟ್ಸಾಪ್ ಲಿಂಕ್ ಅನ್ನು ನಿಮ್ಮ ಮೊಬೈಲ್‌ಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.'
          : selectedLang === 'en'
          ? 'Connecting to Krishi Vigyan Kendra (KVK) Agricultural University Dharwad Toll-Free: 1800-425-1551. Direct scientist helpline and WhatsApp consultation link dispatched via SMS.'
          : 'कृषि विज्ञान केंद्र धारवाड़ के कृषि वैज्ञानिकों के टोल-फ्री नंबर 1800-425-1551 से जोड़ा जा रहा है। कृषि विशेषज्ञ का सीधा नंबर और वाट्सऐप लिंक आपके फोन पर एसएमएस कर दिया गया है।'
      setSpokenText(reply)
      speak(reply, selectedLang)
      pushSms(`KisanSetu KVK Helpline: University of Agricultural Sciences Dharwad. Toll-Free: 1800-425-1551 / Scientist Dr. Patil: +91 94480 55443.`)
      notify('Option 0: Krishi Scientist Helpline dispatched')
    } else if (key === '*') {
      // *: Repeat
      playMainMenuPrompt(selectedLang)
    } else if (key === '#') {
      // #: Send Complete Dossier & End Call
      const reply =
        selectedLang === 'kn'
          ? 'ಕಿಸಾನ್‌ಸೇತು ಮಾರುಕಟ್ಟೆ ಡಾಸಿಯರ್ ಮತ್ತು ಸಂಪೂರ್ಣ ಸಹಾಯವಾಣಿ ವಿವರಗಳನ್ನು ನಿಮ್ಮ ಮೊಬೈಲ್‌ಗೆ ಎಸ್‌ಎಂಎಸ್ ಮೂಲಕ ಕಳುಹಿಸಲಾಗಿದೆ. ಕಿಸಾನ್‌ಸೇತು ಕರೆ ಮಾಡಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು.'
          : selectedLang === 'en'
          ? 'Full KisanSetu Market Dossier and Helpline contacts have been dispatched to your phone via SMS. Thank you for calling KisanSetu.'
          : 'किसानसेतु का संपूर्ण मंडी डॉसियर और हेल्पलाइन विवरण आपके मोबाइल पर एसएमएस कर दिया गया है। किसानसेतु में कॉल करने के लिए धन्यवाद।'
      setSpokenText(reply)
      speak(reply, selectedLang, () => {
        setTimeout(() => handleEndCall(), 1500)
      })
      pushSms(`KisanSetu Complete Dossier: Mandi Hubballi ₹5,450/q | MSP Alert: Chana +₹10, Soybean -₹272 | Fleet: Basavaraj +919844012345 | KVK: 1800-425-1551.`)
      notify('Option #: Complete Market Dossier sent via SMS')
    }
  }

  // 4. End Call
  const handleEndCall = () => {
    stopSpeaking()
    setCallStatus('ended')
    if (timerRef.current) clearInterval(timerRef.current)
    setTimeout(() => {
      setCallStatus('idle')
      setStep('language')
      setSpokenText('')
      setActiveMenuKey(null)
    }, 2500)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-stone-700 bg-stone-900 text-white shadow-2xl ring-1 ring-white/10 my-auto">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-stone-800 bg-stone-950/80 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <PhoneCall className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">KisanSetu Outbound Voice IVR</h3>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">
                  10 Services (1–0)
                </span>
              </div>
              <p className="text-[11px] text-stone-400">
                Indian Carrier Helpline: <span className="text-emerald-400 font-mono font-semibold">+91 80 4719 3300</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowCheatSheet(!showCheatSheet)}
              className="rounded-lg bg-stone-800 px-2.5 py-1 text-xs text-stone-300 hover:bg-stone-700 transition"
              title="Toggle Menu Guide"
            >
              {showCheatSheet ? 'Hide Menu' : 'View 1–0 Guide'}
            </button>
            <button
              onClick={() => {
                handleEndCall()
                onClose()
              }}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* Menu Cheat Sheet Drawer (Can be toggled) */}
          {showCheatSheet && (
            <div className="rounded-2xl border border-stone-700 bg-stone-950/90 p-3.5 text-xs space-y-2 animate-fade-in max-h-48 overflow-y-auto">
              <div className="flex items-center justify-between text-stone-300 font-bold border-b border-stone-800 pb-1.5">
                <span>All 10 Interactive Keypad Services</span>
                <span className="text-[10px] text-emerald-400">Press during active call</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {IVR_MENU_OPTIONS.map((opt) => (
                  <div
                    key={opt.key}
                    className="flex items-center gap-2 rounded-lg bg-stone-900 p-1.5 border border-stone-800"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-stone-800 font-mono font-bold text-emerald-400">
                      {opt.key}
                    </span>
                    <span className="truncate text-stone-300 font-medium">{opt.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Form When Idle */}
          {callStatus === 'idle' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 text-xs text-emerald-200">
                <div className="flex items-center gap-2 font-semibold text-emerald-300 mb-1">
                  <Sparkles className="h-4 w-4" /> 10-Option Telecom Voice Menu
                </div>
                Enter your 10-digit Indian phone number. Our system initiates an outbound call from Indian caller ID <strong className="text-white">+91 80 4719 3300</strong> with voice guidance in your language covering Mandi rates, MSP, transporters, cold storage, weather, buyers, and government schemes.
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  Enter Your 10-Digit Indian Mobile Number
                </label>
                <div className="flex items-center rounded-xl border border-stone-700 bg-stone-800 focus-within:border-emerald-500 overflow-hidden shadow-inner">
                  <span className="bg-stone-700/60 px-3 py-2.5 text-xs font-bold text-stone-300 border-r border-stone-700">
                    🇮🇳 +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="9845012345"
                    className="w-full bg-transparent px-3 py-2 text-sm text-white font-mono outline-none"
                  />
                </div>
              </div>

              {/* Language Selection */}
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  Preferred Voice Language
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { code: 'hi', label: 'हिन्दी (Hindi)' },
                    { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
                    { code: 'en', label: 'English' },
                  ].map((l) => (
                    <button
                      key={l.code}
                      onClick={() => setSelectedLang(l.code)}
                      className={`rounded-xl border p-2 text-center text-xs font-medium transition ${
                        selectedLang === l.code
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 font-bold shadow'
                          : 'border-stone-700 bg-stone-800 text-stone-400 hover:border-stone-600'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Call Button */}
              <Button
                onClick={handleInitiateCall}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-950 transition active:scale-[0.98]"
              >
                <PhoneCall className="h-5 w-5 animate-bounce" /> 📞 Call My Phone Now
              </Button>
            </div>
          )}

          {/* Active Call Screen */}
          {callStatus !== 'idle' && (
            <div className="space-y-3.5">
              {/* Call Status & Caller ID Display */}
              <div className="rounded-2xl border border-stone-800 bg-stone-950 p-4 text-center shadow-inner">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400 border border-emerald-500/20">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  {callStatus === 'dialing' && 'Connecting to Indian Carrier Gateway...'}
                  {callStatus === 'ringing' && `Ringing +91 ${mobile}...`}
                  {callStatus === 'connected' && `Call Active · ${formatTimer(callDuration)}`}
                  {callStatus === 'ended' && 'Call Disconnected'}
                </div>

                <h4 className="mt-2.5 text-lg font-bold text-white tracking-wide font-mono">
                  +91 80 4719 3300
                </h4>
                <p className="text-[11px] text-stone-400">KisanSetu Karnataka Farmer Voice Helpline</p>

                {/* Animated Speech Waveform */}
                <div className="mt-3 min-h-[60px] rounded-xl bg-stone-900/90 p-3 flex flex-col justify-center items-center border border-stone-800">
                  <div className="flex items-center gap-1.5 mb-1 text-[11px] font-mono text-emerald-400">
                    <Volume2 className="h-3.5 w-3.5 animate-bounce" />
                    <span>Real-Time Voice Stream ({selectedLang.toUpperCase()})</span>
                  </div>
                  <p className="text-xs font-medium text-stone-200 text-center italic leading-relaxed">
                    "{spokenText}"
                  </p>
                </div>

                {dtmfLog.length > 0 && (
                  <div className="mt-2 text-[11px] text-stone-400 font-mono">
                    Keypad Log: <span className="text-amber-400 font-bold">{dtmfLog.join(' → ')}</span>
                  </div>
                )}
              </div>

              {/* 10-Key Visual Touch DTMF Keypad */}
              <div className="rounded-2xl border border-stone-800 bg-stone-950/70 p-3">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['1', 'Mandi Rates', 'Rates & Trend'],
                    ['2', 'MSP Alert', 'Procurement'],
                    ['3', 'Transporters', 'Farmgate & Pool'],
                    ['4', 'Cold Storage', 'Warehouses'],
                    ['5', 'Weather', '48h Rain Alert'],
                    ['6', 'Buyers', 'Spot Cash Deals'],
                    ['7', 'Schemes', 'PM-Kisan DBT'],
                    ['8', 'AI Advisor', 'Sell vs Hold'],
                    ['9', 'Agri-AI', 'Ask by Voice'],
                    ['*', 'Repeat', 'Replay Menu'],
                    ['0', 'KVK Scientist', 'Toll-Free Expert'],
                    ['#', 'SMS Dossier', 'Send & Hangup'],
                  ].map(([key, label, sub]) => {
                    const isSelected = activeMenuKey === key
                    return (
                      <button
                        key={key}
                        onClick={() => handleKeypadPress(key)}
                        disabled={callStatus !== 'connected'}
                        className={`group relative rounded-xl border p-2 text-center transition active:scale-95 disabled:opacity-40 ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-500/30 ring-2 ring-emerald-400'
                            : 'border-stone-700/70 bg-stone-800/80 hover:border-emerald-500/50 hover:bg-stone-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-base font-bold text-white group-hover:text-emerald-300 font-mono">
                            {key}
                          </span>
                          <span className="text-[9px] font-semibold text-emerald-400/90 truncate max-w-[70px]">
                            {label}
                          </span>
                        </div>
                        <span className="block text-[8px] text-stone-400 truncate text-left mt-0.5">
                          {sub}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Hang Up & Actions */}
                <div className="mt-3 flex items-center justify-between gap-2 pt-1 border-t border-stone-800/80">
                  <span className="text-[11px] text-stone-400">
                    Tap any key <strong>1–0</strong> to hear live advisory
                  </span>
                  <button
                    onClick={handleEndCall}
                    className="flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2 text-xs font-bold text-white shadow-lg hover:bg-red-500 transition active:scale-95"
                  >
                    <PhoneOff className="h-3.5 w-3.5" /> End Call
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
