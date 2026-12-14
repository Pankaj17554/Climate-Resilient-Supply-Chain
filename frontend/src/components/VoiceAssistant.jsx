import React, { useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Send, X, Bot, Sparkles } from 'lucide-react';
import { CATALOG_ITEMS, getItemLabel } from '../data/cropCatalog';
import { generateLocalBuyers } from '../data/locationService';
import { LOCALES } from '../locales';

const QUICK_PROMPTS = {
  en: ['Tomato spoilage & price?', '70/30 split math', 'Mandi transport vs direct', 'Local buyers nearby', 'Weather risk today'],
  mr: ['टोमॅटो भाव आणि नासाडी?', '७०/३० विभागणी सल्ला', 'मंडी खर्च vs थेट विक्री', 'जवळचे खरेदीदार कोण?', 'आजचे हवामान कसे आहे?'],
  hi: ['टमाटर का भाव और खराबी?', '70/30 विभाजन सलाह', 'मंडी खर्च बनाम सीधी बिक्री', 'नज़दीकी खरीदार कौन हैं?', 'आज का मौसम कैसा है?'],
  gu: ['ટામેટાનો ભાવ અને બગાડ?', '70/30 સ્પ્લિટ સલાહ', 'મંડી ખર્ચ વિરુદ્ધ સીધું વેચાણ', 'નજીકના ખરીદદારો', 'આજનું હવામાન'],
  ta: ['தக்காளி விலை & அழுகல்?', '70/30 பிரிப்பு ஆலோசனை', 'மண்டி vs நேரடி விற்பனை', 'அருகிலுள்ள வாங்குபவர்கள்', 'இன்றைய வானிலை'],
  te: ['టమాటో ధర & నష్టం?', '70/30 విభజన సలహా', 'మండీ vs నేరుగా అమ్మకం', 'సమీప కొనుగోలుదారులు', 'నేటి వాతావరణం'],
};

function detectQueryLanguage(text, fallbackLang) {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0900-\u097F]/.test(text)) {
    // Distinguish Marathi vs Hindi by common Marathi markers
    if (/(आहे|कसे|टोमॅटो|कांदा|नासाडी|विक्री|जवळचे|भाव|मंडी|खरेदीदार|विभागणी)/.test(text)) {
      return 'mr';
    }
    return 'hi';
  }
  const lower = text.toLowerCase();
  if (/(kasa|aahe|kanda|bhav|vikri|sheti)/.test(lower)) return 'mr';
  if (/(kaise|kaisa|mausam|bechna|mandi|kisan)/.test(lower)) return 'hi';
  if (/(kevu|bhav|khedut|vechan)/.test(lower)) return 'gu';
  return fallbackLang || 'en';
}

export default function VoiceBot({ t, lang, locationState, weather }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [speed, setSpeed] = useState(1.05);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Namaste! I am Fasal Mitra. Ask me about any of the 47 crops, 70/30 splits, mandi transport savings, Plan B rescue, local buyers, or live weather!',
    },
  ]);

  const recognitionRef = useRef(null);

  const speakText = (text, targetLang) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = LOCALES[targetLang]?.speechLocale || 'en-IN';
    utter.rate = speed;
    window.speechSynthesis.speak(utter);
  };

  const buildAnswer = (query) => {
    const qLang = detectQueryLanguage(query, lang);
    const lower = query.toLowerCase();
    const buyers = generateLocalBuyers(locationState.locationName, locationState.lat, locationState.lon);

    // Match any of the 47 catalog items
    const matchedCrops = CATALOG_ITEMS.filter((item) => {
      const allNames = Object.values(item.names).map((n) => n.toLowerCase());
      return allNames.some((n) => lower.includes(n)) || lower.includes(item.id.replace('_', ' '));
    });

    if (matchedCrops.length >= 2) {
      const [c1, c2] = matchedCrops;
      const n1 = getItemLabel(c1.id, qLang);
      const n2 = getItemLabel(c2.id, qLang);
      return {
        qLang,
        reply: `${n1} (₹${c1.defaultPrice}/kg, shelf ~${c1.shelfDays}d) vs ${n2} (₹${c2.defaultPrice}/kg, shelf ~${c2.shelfDays}d). ${
          c1.shelfDays < c2.shelfDays
            ? `${n1} spoils faster — prioritize selling ${n1} first and store ${n2} for higher rates.`
            : `${n2} spoils faster — sell ${n2} first while holding ${n1}.`
        }`,
      };
    }

    if (matchedCrops.length === 1) {
      const c = matchedCrops[0];
      const name = getItemLabel(c.id, qLang);
      if (qLang === 'mr') {
        return {
          qLang,
          reply: `${name}: आजचा अंदाजे भाव ₹${c.defaultPrice}/kg (भविष्यात ₹${c.forecastPrice}/kg). टिकवण क्षमता ~${c.shelfDays} दिवस. नासाडी ≥20% झाल्यास Plan B: ${c.rescueProduct} करा.`,
        };
      }
      if (qLang === 'hi') {
        return {
          qLang,
          reply: `${name}: आज का भाव ~₹${c.defaultPrice}/kg (अनुमानित ₹${c.forecastPrice}/kg). शेल्फ लाइफ ~${c.shelfDays} दिन। 20% से अधिक खराबी पर Plan B: ${c.rescueProduct}।`,
        };
      }
      return {
        qLang,
        reply: `${name}: Current benchmark ₹${c.defaultPrice}/kg, forecast ₹${c.forecastPrice}/kg, shelf life ~${c.shelfDays} days. If spoilage reaches ≥20%, Plan B rescue is "${c.rescueProduct}".`,
      };
    }

    if (/(70|30|split|विभागणी|विभाजन|સ્પ્લિટ|பிரிப்பு|విభజన)/.test(lower)) {
      return {
        qLang,
        reply:
          qLang === 'mr'
            ? '७०/३० स्मार्ट विभागणी म्हणजे आज ७०% माल विकून रोख रक्कम मिळवा आणि ३०% माल गोदाम/शीतगृहात वाढीव भावासाठी ठेवा.'
            : qLang === 'hi'
            ? '70/30 स्प्लिट का मतलब है 70% उपज आज बेचकर तुरंत नकदी पाएं और 30% को बेहतर दाम के लिए सुरक्षित स्टोर करें।'
            : 'The 70/30 Smart Split sells 70% today for guaranteed cash flow and holds 30% in storage to capture forecast price upside while limiting spoilage exposure.',
      };
    }

    if (/(mandi|transport|hamali|मंडी|वाहतूक|खर्च|मंडी खर्च)/.test(lower)) {
      return {
        qLang,
        reply:
          'Selling at APMC Mandi deducts ~6% commission + transport (₹28/km) + hamali (~₹250). Selling directly via cropWise to local hotels, malls, and societies keeps 100% of that margin in your pocket!',
      };
    }

    if (/(rescue|plan b|spoil|नासाडी|बचाव|खराबी)/.test(lower)) {
      return {
        qLang,
        reply:
          'When spoilage risk hits 20% or higher, Plan B Rescue automatically recommends converting perishable stock into puree, dehydrated flakes, pulp, or dal/oil processing so you never dump a harvest at a loss.',
      };
    }

    if (/(buyer|hotel|mall|society|खरेदीदार|जवळचे|नज़दीकी|வாங்குபவர்கள்|కొనుగోలుదారులు)/.test(lower)) {
      const top = buyers.slice(0, 3).map((b) => `${b.name} (${b.distanceKm} km)`).join(', ');
      return {
        qLang,
        reply: `Active local buyers near ${locationState.shortName || locationState.locationName}: ${top}. You can send direct quotes from the Farmer Portal!`,
      };
    }

    if (/(weather|rain|temp|humidity|हवामान|पाऊस|मौसम|வானிலை|వాతావరణం)/.test(lower)) {
      return {
        qLang,
        reply: `Live weather in ${locationState.locationName}: ${weather.temperature_c}°C, ${weather.humidity_pct}% humidity, and ${weather.rain_prob}% rain probability. ${
          weather.rain_prob > 40 ? 'Avoid Open storage today — shift to Godown or Cold Storage!' : 'Storage conditions are moderate today.'
        }`,
      };
    }

    return {
      qLang,
      reply: `In ${locationState.locationName} (${weather.temperature_c}°C, ${weather.humidity_pct}% RH), check your urgency-sorted batches, try the 70/30 split slider, or tap a crop name (like Tomato, Onion, Mango, Soybean) for instant advice!`,
    };
  };

  const handleSend = (textOverride) => {
    const query = (textOverride ?? input).trim();
    if (!query) return;
    const { qLang, reply } = buildAnswer(query);
    setMessages((prev) => [...prev, { role: 'user', text: query }, { role: 'bot', text: reply }]);
    if (!textOverride) setInput('');
    speakText(reply, qLang);
  };

  const toggleVoiceInput = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: 'Voice recognition is not supported in this browser. Please type your question below.' },
      ]);
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = t.speechLocale || 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setListening(false);
      handleSend(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const prompts = QUICK_PROMPTS[lang] || QUICK_PROMPTS.en;

  return (
    <div className={`fixed z-50 ${open ? 'bottom-3 left-3 right-3 sm:left-auto sm:bottom-5 sm:right-5' : 'bottom-4 right-4 sm:bottom-5 sm:right-5'}`}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-xs sm:text-sm shadow-2xl flex items-center gap-2 hover:scale-105 transition cursor-pointer"
        >
          <Bot className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>{t.nav.voiceAssistant}</span>
        </button>
      ) : (
        <div className="w-full sm:w-[390px] glass-dark rounded-3xl shadow-2xl border border-emerald-400/30 overflow-hidden flex flex-col max-h-[78vh] sm:max-h-[540px]">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-emerald-600/80 to-teal-700/80 flex items-center justify-between">
            <div className="flex items-center gap-2 text-white">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <div>
                <div className="font-display font-bold text-base leading-none">{t.nav.voiceAssistant}</div>
                <div className="text-[10px] text-emerald-100">Multilingual Voice & Crop Advisor</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Volume2 className="w-3.5 h-3.5 text-white" />
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="bg-slate-900/70 text-white text-[10px] rounded-lg px-1.5 py-0.5 outline-none"
                title="Speech Speed"
              >
                <option value={0.9}>0.9x</option>
                <option value={1.05}>1.05x</option>
                <option value={1.25}>1.25x</option>
                <option value={1.5}>1.5x</option>
              </select>
              <button type="button" onClick={() => setOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-2xl max-w-[88%] ${
                  m.role === 'user'
                    ? 'ml-auto bg-emerald-500 text-slate-950 font-semibold'
                    : 'bg-white/10 text-slate-100 border border-white/10'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSend(p)}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-emerald-500/25 text-[10px] font-semibold text-emerald-200 border border-white/10 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-white/10 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`p-2 rounded-xl transition cursor-pointer ${
                listening ? 'bg-rose-500 text-white animate-pulse' : 'bg-white/10 text-emerald-300 hover:bg-white/20'
              }`}
              title="Voice Input"
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in any language..."
              className="flex-1 bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 outline-none"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
