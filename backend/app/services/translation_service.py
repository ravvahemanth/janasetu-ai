from typing import Dict, List, Optional

# Honest capability matrix — never invent unsupported speech or full fluency claims.
LANGUAGE_REGISTRY: List[Dict] = [
    {
        "code": "en",
        "name": "English",
        "native_name": "English",
        "bcp47": "en-IN",
        "text_support": "full",
        "ai_explanation_support": "full",
        "tts_support": "browser_supported",
        "stt_support": "browser_supported",
        "support_note": "Full document understanding, translation, and Indian English voice support in modern browsers.",
        "dialects": [
            {"code": "en-IN", "label": "Indian English (Simple)"},
            {"code": "en-GB", "label": "Standard English"},
        ],
    },
    {
        "code": "te",
        "name": "Telugu",
        "native_name": "తెలుగు",
        "bcp47": "te-IN",
        "text_support": "full",
        "ai_explanation_support": "full",
        "tts_support": "browser_dependent",
        "stt_support": "browser_supported",
        "support_note": "Full AI explanation and simple-language translation. Voice output depends on installed browser/OS Telugu TTS voices; graceful text fallback is shown if unavailable.",
        "dialects": [
            {"code": "te-TS", "label": "Telangana Telugu"},
            {"code": "te-AP", "label": "Coastal / Rayalaseema Telugu"},
        ],
    },
    {
        "code": "hi",
        "name": "Hindi",
        "native_name": "हिन्दी",
        "bcp47": "hi-IN",
        "text_support": "full",
        "ai_explanation_support": "full",
        "tts_support": "browser_dependent",
        "stt_support": "browser_supported",
        "support_note": "Full AI explanation and simple-language translation. Voice output/input supported in Chrome/Edge with Hindi voices installed.",
        "dialects": [
            {"code": "hi-simple", "label": "Simple Spoken Hindi (Saral)"},
            {"code": "hi-std", "label": "Standard Hindi"},
        ],
    },
    {
        "code": "gu",
        "name": "Gujarati",
        "native_name": "ગુજરાતી",
        "bcp47": "gu-IN",
        "text_support": "full",
        "ai_explanation_support": "full",
        "tts_support": "browser_dependent",
        "stt_support": "browser_supported",
        "support_note": "Full AI explanation, simple-language translation, and cross-lingual document Q&A. Speech output depends on installed browser/OS Gujarati TTS voices (Sarvam Gujarati speaker IDs are not yet verified in this build); graceful text fallback is shown if unavailable.",
        "dialects": [
            {"code": "gu-simple", "label": "Simple Spoken Gujarati"},
            {"code": "gu-kathiawadi", "label": "Kathiawadi / Saurashtra Gujarati"},
            {"code": "gu-std", "label": "Standard Gujarati"},
        ],
    },
    {
        "code": "bhb",
        "name": "Bhili",
        "native_name": "भीली / ભીલી (Bhili)",
        "bcp47": "gu-IN",
        "text_support": "experimental_glossary",
        "ai_explanation_support": "experimental",
        "tts_support": "unsupported",
        "stt_support": "unsupported",
        "support_note": "Experimental community-glossary support only (Gujarati/Devanagari bridge script). Native Bhili OCR, speech recognition (STT), and text-to-speech (TTS) are NOT currently available — text output with honest Gujarati/Hindi fallback is provided without claiming authoritative fluency.",
        "dialects": [
            {"code": "bhb-guj", "label": "Bhili (Gujarati script — experimental)"},
            {"code": "bhb-dev", "label": "Bhili (Devanagari script — experimental)"},
        ],
    },
    {
        "code": "gon",
        "name": "Gondi",
        "native_name": "गोण्डी / కోయ (Gondi)",
        "bcp47": "hi-IN",
        "text_support": "experimental_glossary",
        "ai_explanation_support": "experimental",
        "tts_support": "unsupported",
        "stt_support": "unsupported",
        "support_note": "Experimental text assistance paired with community glossary terms (Devanagari/Telugu script). Native browser speech recognition and speech synthesis are NOT currently available for Gondi — text output with optional Hindi/Telugu fallback is provided honestly.",
        "dialects": [
            {"code": "gon-dev", "label": "Gondi (Devanagari script — experimental)"},
            {"code": "gon-tel", "label": "Gondi / Koya (Telugu script — experimental)"},
        ],
    },
    {
        "code": "lmn",
        "name": "Lambadi (Banjara)",
        "native_name": "लम्बाडी / బంజారా (Lambadi)",
        "bcp47": "te-IN",
        "text_support": "experimental_glossary",
        "ai_explanation_support": "experimental",
        "tts_support": "unsupported",
        "stt_support": "unsupported",
        "support_note": "Experimental text assistance paired with community glossary terms. Native browser speech recognition and speech synthesis are NOT currently available for Lambadi — text output with optional Telugu/Hindi fallback is provided honestly.",
        "dialects": [
            {"code": "lmn-tel", "label": "Lambadi (Telugu script — experimental)"},
            {"code": "lmn-dev", "label": "Lambadi (Devanagari script — experimental)"},
        ],
    },
]

# Seed community glossary for complex government / banking / legal terms.
COMMUNITY_GLOSSARY: List[Dict[str, str]] = [
    {
        "term": "Income Certificate",
        "en": "Official paper from the Tehsildar/MRO showing how much money your family earns in a year.",
        "te": "మీ కుటుంబం సంవత్సరానికి ఎంత సంపాదిస్తుందో చూపించే MRO/తహసీల్దార్ వారి అధికారిక పత్రం.",
        "hi": "तहसीलदार/MRO द्वारा जारी सरकारी कागज़ जो बताता है कि आपके परिवार की सालाना कमाई कितनी है।",
        "gu": "તહસીલદાર/મામલતદાર દ્વારા આપવામાં આવતું સરકારી પ્રમાણપત્ર જે તમારા પરિવારની વાર્ષિક આવક દર્શાવે છે.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "परिवार त सालभर कमाई दखाड़ने वाला सरकारी कागज़ (MRO प्रमाण पत्र)।",
        "lmn": "कुटुंब री साल री कमाई बतावे वाला सरकारी कागद (MRO सर्टिफिकेट)।",
    },
    {
        "term": "Beneficiary",
        "en": "The person who receives the money, scholarship, or help from the scheme.",
        "te": "ఈ పథకం ద్వారా డబ్బు లేదా స్కాలర్‌షిప్ సహాయం పొందే వ్యక్తి.",
        "hi": "वह व्यक्ति जिसे योजना का पैसा, छात्रवृत्ति या लाभ मिलता है।",
        "gu": "જે વ્યક્તિને યોજનાના પૈસા, શિષ્યવૃત્તિ અથવા સહાય મળે છે.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "जेन योजना रो पैसा या मदद मिले तोर मानुस।",
        "lmn": "जको आदमी ने योजना रो लाभ या पैसा मिले।",
    },
    {
        "term": "Domicile / Residence Certificate",
        "en": "Proof that you live permanently in a particular state or village.",
        "te": "మీరు ఒక నిర్దిష్ట రాష్ట్రం లేదా గ్రామంలో నివసిస్తున్నారని నిరూపించే పత్రం.",
        "hi": "यह प्रमाण कि आप किस राज्य या गाँव के स्थायी निवासी हैं।",
        "gu": "તમે કોઈ ચોક્કસ રાજ્ય કે ગામના કાયમી રહેવાસી છો તેનો સરકારી પુરાવો.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "तुमी कोन गाँव या राज्य मा रेहतुर इरो प्रमाण।",
        "lmn": "तम कुणसे गाँव या राज्य रा रहवासी छो, उरो प्रमाण।",
    },
    {
        "term": "Aadhaar Seeding / DBT",
        "en": "Linking your Aadhaar number to your bank account so government money arrives directly.",
        "te": "ప్రభుత్వ డబ్బు నేరుగా మీ బ్యాంకు ఖాతాలోకి రావడానికి ఆధార్ నంబర్‌ను బ్యాంకుతో కలపడం.",
        "hi": "सरकारी पैसा सीधे बैंक खाते में पाने के लिए आधार नंबर को खाते से जोड़ना।",
        "gu": "સરકારી સહાય સીધી બેંક ખાતામાં આવે તે માટે આધાર નંબરને ખાતા સાથે જોડવો.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "सरकारी पैसा सीधा बैंक खाता मा आए बाते आधार जोड़ना।",
        "lmn": "सरकारी पैसा सीधो बैंक खाता मा आवे सारु आधार जोड़नो।",
    },
    {
        "term": "Renewal",
        "en": "Applying again every year to keep receiving the scholarship or benefit.",
        "te": "స్కాలర్‌షిప్ లేదా సహాయం కొనసాగాలంటే ప్రతి సంవత్సరం మళ్ళీ దరఖాస్తు చేయడం.",
        "hi": "योजना या छात्रवृत्ति जारी रखने के लिए हर साल दोबारा आवेदन करना।",
        "gu": "શિષ્યવૃત્તિ અથવા સહાય ચાલુ રાખવા માટે દર વર્ષે ફરીથી અરજી કરવી.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "मदद चालु रखे बाते हर साल फिनसे अर्जी करना।",
        "lmn": "योजना चालू राखने सारु हर साल पाछो फॉर्म भरनो।",
    },
    {
        "term": "Penalty / Late Fee",
        "en": "Extra money you must pay if you miss a deadline or break a rule.",
        "te": "గడువు దాటినప్పుడు లేదా నిబంధన ఉల్లంఘించినప్పుడు అదనంగా కట్టాల్సిన జరిమానా.",
        "hi": "तय तारीख चूकने या नियम तोड़ने पर भरना पड़ने वाला अतिरिक्त शुल्क/जुर्माना।",
        "gu": "છેલ્લી તારીખ ચૂકી જવાથી અથવા નિયમ ભંગ કરવાથી ભરવી પડતી વધારાની રકમ કે દંડ.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "तारीख निकल जाने पर ज्यादा भरे वाला दंड पैसा।",
        "lmn": "तारीख निकळ जावे तो ज्यादा भरणो पड़े वो दंड।",
    },
    {
        "term": "Nominee",
        "en": "A trusted family member named to receive insurance or bank money if something happens to you.",
        "te": "మీకు ఏదైనా జరిగితే బీమా లేదా బ్యాంకు డబ్బు పొందేందుకు మీరు పేరు పెట్టిన కుటుంబ సభ్యుడు.",
        "hi": "परिवार का वह व्यक्ति जिसका नाम आप बीमा या बैंक खाते का पैसा पाने के लिए दर्ज करते हैं।",
        "gu": "તમને કંઈ થાય તો વીમા કે બેંકની રકમ મેળવવા માટે તમે જેનું નામ નોંધાવો તે પરિવારના સભ્ય.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "बैंक या बीमा पैसा मिले बाते चुनने वाला घर रो मानुस।",
        "lmn": "बीमा या बैंक रा पैसा सारु लिखायो परिवार रो मानुस।",
    },
    {
        "term": "Caste / Community Certificate",
        "en": "Official certificate confirming your SC, ST, BC, or tribal community status.",
        "te": "మీ SC, ST, BC లేదా గిరిజన వర్గాన్ని ధృవీకరించే అధికారిక పత్రం.",
        "hi": "आपके SC, ST, BC या आदिवासी समुदाय की पुष्टि करने वाला सरकारी प्रमाण पत्र।",
        "gu": "તમારા SC, ST, OBC અથવા આદિવાસી સમુદાયની પુષ્ટિ કરતું સરકારી પ્રમાણપત્ર.",
        "bhb": "Experimental — see Gujarati/Hindi meaning above. Community validation pending.",
        "gon": "तुमर समाज (SC/ST/आदिवासी) रो सरकारी प्रमाण पत्र।",
        "lmn": "तमारे समाज (SC/ST/बंजारा) रो सरकारी सर्टिफिकेट।",
    },
]


def get_language_info(code: str) -> Dict:
    for lang in LANGUAGE_REGISTRY:
        if lang["code"] == code:
            return lang
    return LANGUAGE_REGISTRY[0]


def get_language_label(code: str, dialect: Optional[str] = None) -> str:
    info = get_language_info(code)
    if dialect:
        for d in info.get("dialects", []):
            if d["code"] == dialect:
                return f"{info['name']} ({d['label']})"
    return info["name"]


def find_glossary_matches(text: str, target_language: str) -> List[Dict[str, str]]:
    """Return glossary entries whose term appears in the provided text."""
    lower = text.lower()
    matches: List[Dict[str, str]] = []
    for entry in COMMUNITY_GLOSSARY:
        term = entry["term"]
        key_parts = [p.strip().lower() for p in term.split("/")]
        if any(p in lower for p in key_parts):
            matches.append(
                {
                    "term": term,
                    "meaning": entry.get(target_language) or entry["en"],
                    "english": entry["en"],
                }
            )
    return matches
