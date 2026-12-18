import type { Dictionary } from "./en";

/**
 * Kiswahili customer-facing copy.
 *
 * Agreed terminology:
 *   Cart      → Kikapu
 *   Checkout  → Kamilisha Agizo
 *   Order     → Agizo
 *
 * Catalogue content is NOT translated here. Product names, brand names, pack
 * sizes and category names come from the Product Master in English and fall
 * back to English on this side of the site. Translating them would mean
 * inventing catalogue data the master does not hold.
 */

export const sw: Dictionary = {
  a11y: {
    mainNav: "Menyu kuu",
    breadcrumb: "Mahali ulipo",
  },
  common: {
    loading: "Inapakia…",
  },
  adminCatalogue: {
  "viewCatalogue": "Tazama katalogi",
  "signedOutBody": "Ingia tena ili kuona katalogi.",
  "signedOutTitle": "Hujaingia kwenye akaunti",
  "forbiddenTitle": "Huna ruhusa ya kuona katalogi",
  "forbiddenBody": "Akaunti yako haiwezi kuona katalogi. Omba ruhusa kwa Mmiliki.",
  "back": "Rudi kwenye muhtasari",
  "signIn": "Ingia tena",
  "errorTitle": "Hatukuweza kupakia katalogi",
  "errorBody": "Hatukuweza kuthibitisha ruhusa yako au kupakia katalogi ya sasa, kwa hiyo hatuonyeshi idadi ya bidhaa zilizopo. Jaribu tena. Tatizo likiendelea, mjulishe Mmiliki.",
  "retry": "Jaribu tena",
  "loading": "Inapakia katalogi",
  "slow": "Inachukua muda mrefu kuliko kawaida.",
  "reload": "Pakia ukurasa tena",
  "inventoryEmpty": "Bado hakuna bidhaa",
  "mediaEmpty": "Hakuna bidhaa kwenye maktaba ya picha",
  "emptyBody": "Bidhaa huonekana hapa zikishaongezwa kwenye katalogi. Kama ulitarajia kuona bidhaa, mjulishe Mmiliki.",
  "filteredTitle": "Hakuna bidhaa zinazolingana",
  "filteredBody": "Jaribu utafutaji au kichujio kingine. Bidhaa zako zote bado zipo.",
  "clear": "Ondoa vichujio"
},
  serviceArea: "maeneo teule ya Dar es Salaam",

  meta: {
    siteTitle: "Jojo Usafi — Bidhaa za nyumbani, zinaletwa Dar",
    siteDescription:
      "Bidhaa za usafi na utunzaji wa mwili zinaletwa katika maeneo teule ya Dar es Salaam. Agiza mtandaoni, lipa zinapowasili.",
    shopTitle: "Bidhaa zote",
    shopDescription:
      "Vinjari kila bidhaa ya nyumbani ya Jojo Usafi, zinaletwa Dar es Salaam.",
    cartTitle: "Kikapu chako",
    checkoutTitle: "Kamilisha Agizo",
    trackTitle: "Fuatilia agizo lako",
    contactTitle: "Wasiliana nasi",
    contactDescription:
      "Wasiliana na timu ya Jojo Usafi kuhusu agizo, eneo la usafirishaji au bidhaa.",
    notFoundTitle: "Ukurasa haukupatikana",
  },

  nav: {
    home: "Mwanzo",
    shop: "Bidhaa Zote",
    track: "Fuatilia Agizo",
    contact: "Wasiliana",
  },

  header: {
    searchPlaceholder: "Tafuta bidhaa…",
    searchLabel: "Tafuta bidhaa",
    cart: "KIKAPU",
    openMenu: "Fungua menyu",
    closeMenu: "Funga menyu",
    homeLabel: "Mwanzo wa Jojo Usafi",
    menuTitle: "Menyu",
    shopByCategory: "Nunua kwa aina",
    chatWithSupport: "Ongea na huduma kwa wateja",
  },

  announcements: [
    "Tunafikisha katika maeneo teule ya Dar es Salaam",
    "Lipa ukipokea — lipa agizo lako linapowasili",
    "Agiza kwa hatua chache",
  ],

  hero: {
    badge: "Bidhaa za nyumbani, zinaletwa",
    titleTop: "Nyumba safi zaidi.",
    titleBottom: "Bila safari.",
    proofGenuine: "Bidhaa halisi",
    proofDelivered: "Zinaletwa Dar",
    proofPay: "Lipa unapopokea",
    body: "Kuanzia sabuni ya kuoga hadi dumu la lita 20 la sabuni, Jojo Usafi inaleta bidhaa za nyumbani mlangoni kwako katika {area}.",
    ctaShop: "Nunua bidhaa zote",
    ctaTrack: "Fuatilia agizo langu",
    scrollToShop: "Nenda kwenye bidhaa",
  },

  categories: {
    title: "Nunua kwa aina",
    viewAll: "Ona zote",
    productCount: "Bidhaa {count}",
  },

  home: {
    bestSellers: "Zinazouzwa zaidi",
    thisMonth: "Mwezi huu",
    shopAll: "Nunua zote",
    viewAll: "Ona zote",
    deliveryEyebrow: "Tunapofikisha",
    deliveryTitle: "Tunafikisha katika {area}.",
    deliveryBody:
      "Tuambie eneo lako unapokamilisha agizo, nasi tutathibitisha muda wa kufikisha kabla ya kuondoka. Huna uhakika kama tunafika kwako? Tuulize.",
    deliveryCta: "Angalia eneo langu",
  },

  trust: {
    title: "Kiwango cha Jojo Usafi.",
    subtitle: "Kwa nini nyumba za Dar es Salaam zinajaza tena nasi.",
    pillarPriceTitle: "Bei za haki",
    pillarPriceBody:
      "Tunanunua moja kwa moja kutoka kiwandani, hivyo unalipa bei ya duka bila nyongeza ya duka.",
    pillarSafeTitle: "Salama kwa familia",
    pillarSafeBody:
      "Zina nguvu dhidi ya uchafu, zimetengenezwa kwa matumizi ya kila siku nyumbani karibu na watoto na wanyama.",
    pillarHeavyTitle: "Tunabeba nzito",
    pillarHeavyBody:
      "Dumu la lita 20 si jambo la kupanda nalo daladala. Tunalileta mlangoni kwako badala yake.",
  },

  brands: {
    eyebrow: "Kwenye rafu zetu",
    title: "Chapa tunazouza.",
    body: "Kwa sasa tunauza bidhaa za EcoPlus, na tunaendelea kuongeza chapa kadri nyumba za Dar es Salaam zinavyoomba.",
  },

  how: {
    title: "Jinsi ya kuagiza.",
    subtitle: "Hakuna akaunti. Hakuna malipo ya awali. Zinaletwa katika {area}.",
    step: "Hatua {n}",
    step1Title: "Ongeza unachohitaji",
    step1Body:
      "Vinjari bidhaa, chagua ukubwa, kisha weka agizo mtandaoni. Huhitaji akaunti.",
    step2Title: "Tunathibitisha usafirishaji",
    step2Body:
      "Timu yetu inathibitisha agizo lako na muda wa kufikisha katika eneo lako Dar es Salaam.",
    step3Title: "Lipa linapowasili",
    step3Body:
      "Lipa ukipokea — lipa kwa fedha taslimu au kwa simu agizo lako likiwa mikononi mwako.",
    ctaStart: "Anza agizo",
    ctaAsk: "Uliza swali",
    note: "WhatsApp ipo kwa msaada — huhitaji kuitumia kuweka agizo.",
  },

  footer: {
    blurb:
      "Bidhaa za usafi wa nyumbani na utunzaji wa mwili, zinaletwa katika {area}. Agiza mtandaoni, lipa zinapowasili.",
    whatsappCta: "Ongea kwenye WhatsApp",
    shop: "Nunua",
    categories: "Aina",
    company: "Jojo Usafi",
    allProducts: "Bidhaa Zote",
    trackOrder: "Fuatilia Agizo Lako",
    contactUs: "Wasiliana Nasi",
    ordersAnytime: "Agiza mtandaoni, wakati wowote.",
    rights: "© {year} Jojo Usafi. Haki zote zimehifadhiwa.",
    pricesIn: "Bei ni kwa",
    delivering: "Tunafikisha katika {area}",
  },

  returns: {
    title: "Kurudisha bidhaa na kurejeshewa pesa",
    damaged:
      "Bidhaa isiyofunguliwa wala kutumika ikifika imeharibika au si uliyoagiza, liambie duka ndani ya saa 24 baada ya kuletewa. Tutakubadilishia bidhaa hiyo au kukurejeshea pesa zake.",
    opened:
      "Hatupokei bidhaa za usafi zilizofunguliwa au kutumika, isipokuwa zikiwa na hitilafu.",
    confirm: "Duka litakuthibitishia kwa simu au WhatsApp.",
    refundWay: "Pesa hurejeshwa kwa njia ile ile uliyolipa.",
    contact: "Kuripoti tatizo, wasiliana na duka kwa kutumia mawasiliano yaliyo kwenye tovuti hii.",
  },

  shop: {
    breadcrumbHome: "Mwanzo",
    breadcrumbShop: "Bidhaa",
    allProducts: "Bidhaa zote",
    allBlurb: "Kila bidhaa ya nyumbani tunayofikisha Dar es Salaam.",
    brandBlurb: "Kila ukubwa wa {brand} tunaouza.",
    filterAll: "Bidhaa zote",
    sortLabel: "Panga bidhaa",
    sortFeatured: "Zinazouzwa zaidi kwanza",
    sortPriceAsc: "Bei: chini kwenda juu",
    sortPriceDesc: "Bei: juu kwenda chini",
    sortName: "Kialfabeti (A–Z)",
    countOne: "Bidhaa {count}",
    countMany: "Bidhaa {count}",
    matching: "zinazolingana na",
    emptyTitle: "Hakuna kitu hapa bado",
    emptyBody:
      "Hatukupata bidhaa kwa hilo. Jaribu utafutaji mwingine, au vinjari rafu nzima.",
    emptyCta: "Vinjari bidhaa zote",
  },

  product: {
    chooseSize: "Chagua ukubwa",
    itemCode: "Namba ya bidhaa",
    packSize: "Ukubwa",
    category: "Aina",
    suppliedBy: "Imeletwa na",
    goesWith: "Huenda pamoja na",
    viewAll: "Ona zote",
    addToCart: "Weka kikapuni",
    outOfStock: "Haipatikani",
    soldOut: "Imeisha",
    viewCart: "Ona kikapu",
    quantityStatus: "{name}: idadi {count} kikapuni",
    addAria: "Weka {name} kikapuni",
    increaseAria: "Ongeza idadi ya {name}",
    reduceAria: "Punguza idadi ya {name}",
    removeAria: "Ondoa {name} kikapuni",
    promiseDelivery: "Inafikishwa katika {area}",
    promisePay: "Lipa ukipokea — lipa inapowasili",
    promiseGenuine: "Bidhaa halisi, zimefungwa kutoka kiwandani",
    photoAlt: "{name}, {size}",
  },

  cart: {
    title: "Kikapu chako",
    subtitle:
      "Gharama ya usafirishaji inaongezwa unapokamilisha agizo, tukishajua eneo lako Dar es Salaam.",
    loading: "Inapakia kikapu chako",
    emptyTitle: "Kikapu chako ni kitupu",
    emptyBody: "Ongeza bidhaa chache nazo zitaonekana hapa.",
    startShopping: "Anza kununua",
    continueShopping: "Endelea kununua",
    subtotal: "Jumla ndogo",
    deliveryNote:
      "Gharama ya usafirishaji inahesabiwa unapokamilisha agizo, kulingana na eneo lako Dar es Salaam.",
    checkout: "Kamilisha Agizo",
    viewFullCart: "Ona kikapu kizima",
    payOnDelivery: "Lipa agizo lako linapowasili · {area}",
    closeCart: "Funga kikapu",
    itemsOne: "Bidhaa {count}",
    itemsMany: "Bidhaa {count}",
    viewCartWithCount: "Ona kikapu · {items}",
    orderSummary: "Muhtasari wa agizo",
    subtotalWithCount: "Jumla ndogo ({items})",
    deliveryRow: "Usafirishaji",
    deliveryCalculated: "Itahesabiwa unapokamilisha agizo",
    totalSoFar: "Jumla hadi sasa",
    each: "kila moja",
    payNoteFull: "Lipa ukipokea — lipa agizo lako linapokufikia, popote katika {area}.",
  },

  checkout: {
    attempt: {
  "needsCheckingTitle": "Agizo lako linahitaji kukaguliwa",
  "VALIDATION_ERROR": "Tafadhali kagua taarifa zako na ujaribu tena. Usiache agizo hili unapofanya marekebisho.",
  "CHECKOUT_REJECTED": "Ombi hili halikuweka agizo. Kagua kikapu chako na taarifa za usafirishaji, kisha ujaribu tena.",
  "ATTEMPT_CONFLICT": "Taarifa hizi hazilingani na agizo lako la awali. Rejesha agizo hilo, au chagua kuweka agizo jipya tofauti.",
  "ATTEMPT_KEY_INVALID": "Hatukuweza kutambua ombi hili. Kagua tena agizo lako lililohifadhiwa; tutalitunza salama unapofanya hivyo.",
  "CHECKOUT_UNCERTAIN": "Hatuna uhakika kama agizo lako limepokelewa. Kagua tena kwa kutumia taarifa zako zilizohifadhiwa; kufanya hivyo hakutaweka agizo la pili.",
  "storageUnavailable": "Kurejesha agizo hakuwezekani kwenye kivinjari hiki. Ruhusu hifadhi ya kipindi (session storage) na upakie ukurasa tena kabla ya kuweka au kukagua agizo. Hatuwezi kutuma ombi lingine kwa usalama hadi urejeshaji upatikane.",
  "recoveryTitle": "Kagua agizo lako la awali",
  "recoveryBody": "Agizo lako la awali huenda bado linasubiri uthibitisho. Likague kwa kutumia taarifa ulizotuma, hata kama kikapu chako au machaguo ya usafirishaji yamebadilika.",
  "recover": "Rejesha agizo langu la awali",
  "newOrder": "Weka agizo jipya",
  "newOrderWarning": "Agizo lako la awali linaweza kuwa tayari limewekwa. Kuchagua agizo jipya kunamaanisha kuweka agizo tofauti, si kujaribu tena agizo la awali.",
  "pending": "Tunakagua agizo lako. Tafadhali subiri.",
  "ready": "Agizo lako lililohifadhiwa liko tayari kukaguliwa.",
  "correct": "Sahihisha taarifa zako hapa chini na utume tena.",
  "newOrderReady": "Umechagua agizo jipya tofauti. Kagua taarifa hapa chini kabla ya kuliweka."
},
    breadcrumbCart: "Kikapu",
    breadcrumbCheckout: "Kamilisha Agizo",
    title: "Kamilisha Agizo",
    subtitle: "Tuambie tufikishe wapi. Unalipa agizo lako linapowasili.",
    yourDetails: "Taarifa zako",
    fullName: "Jina kamili",
    fullNamePlaceholder: "Jina lako",
    phone: "Namba ya simu",
    phonePlaceholder: "07XX XXX XXX",
    phoneHelp:
      "Tunapiga simu au kutuma ujumbe kwenye namba hii kuthibitisha usafirishaji wako.",
    delivery: "Usafirishaji",
    area: "Eneo Dar es Salaam",
    areaPlaceholder: "mf. Mikocheni, Mbezi Beach",
    directions: "Mtaa na maelekezo",
    directionsPlaceholder: "Mtaa, jengo, alama iliyo karibu nawe",
    placeOrder: "Weka agizo",
    notConnected:
      "Kukamilisha agizo bado hakujaunganishwa — huu ni muonekano wa awali. Hakuna agizo lililotengenezwa wala kitu kilichotumwa.",
    orderSummary: "Muhtasari wa agizo",
    emptyCart: "Kikapu chako ni kitupu.",
    addSomething: "Ongeza kitu kwanza",
    subtotal: "Jumla ndogo",
    deliveryRow: "Usafirishaji",
    deliveryValue: "Itathibitishwa na eneo lako",
    payNote:
      "Lipa ukipokea — lipa kwa fedha taslimu au kwa simu agizo lako linapokufikia katika {area}.",
    required: "Inahitajika",
    optional: "Si lazima",
    email: "Barua pepe",
    emailPlaceholder: "wewe@mfano.com",
    emailHelp: "Si lazima. Kwa mawasiliano kuhusu agizo hili.",
    zone: "Eneo la usafirishaji",
    zoneChoose: "Chagua eneo lako",
    zoneNone: "Bado hatujaweka maeneo ya usafirishaji. Tafadhali tuandikie ili kuagiza.",
    notes: "Maelezo ya usafirishaji",
    preferredTime: "Muda unaopendelea wa kuletewa",
    noPreference: "Wakati wowote",
    shortenNotes: "Fupisha maelekezo ili uchague muda.",
    notesPlaceholder: "Rangi ya geti, ghorofa, muda mzuri wa kupiga simu",
    payment: "Ungependa kulipa vipi?",
    paymentCash: "Lipa fedha taslimu ukipokea",
    paymentCashNote: "Mlipe dereva fedha taslimu agizo lako linapowasili.",
    paymentDigital: "Lipa kwa simu ukipokea",
    paymentDigitalNote: "Lipa kwa fedha za simu agizo lako linapowasili.",
    free: "BURE",
    discount: "Punguzo",
    total: "Jumla",
    placeOrderWithTotal: "Weka agizo — {total}",
    placing: "Tunaweka agizo lako…",
    checkingPrices: "Tunakagua bei na bidhaa zilizopo…",
    pricesUnavailable: "Hatukuweza kukagua kikapu chako kwa sasa.",
    priceUpdated: "Bei zilizo hapa chini ni za leo, zimechukuliwa dukani sasa hivi.",
    basketProblem: "Hatukuweza kukamilisha agizo hilo",
    fixBasket: "Badilisha kikapu changu",
    tryAgain: "Jaribu tena",
  },
  confirmation: {
    eyebrow: "Agizo limepokelewa",
    title: "Agizo limepokelewa",
    subtitle: "Asante, {name}. Tutakupigia simu kuthibitisha.",
    orderNumberLabel: "Namba ya agizo lako",
    keepSafe: "Hifadhi namba hii — utaihitaji kufuatilia agizo lako.",
    items: "Ulichoagiza",
    subtotal: "Jumla ndogo",
    delivery: "Usafirishaji",
    total: "Jumla",
    deliveringTo: "Tunafikisha",
    paying: "Unalipa kwa",
    trackMyOrder: "Fuatilia agizo langu",
    whatsappUs: "Una swali? Tuandikie WhatsApp",
    whatsappMessage: "Habari Jojo Usafi, nina swali kuhusu agizo {order}.",
    keepShopping: "Endelea kununua",
  },
  orderStatus: {
    new: "Agizo limepokelewa",
    awaiting_confirmation: "Tunasubiri uthibitisho",
    confirmed: "Limethibitishwa",
    preparing: "Linaandaliwa",
    out_for_delivery: "Linasafirishwa",
    completed: "Limefikishwa",
    cancelled: "Limeghairiwa",
    delivery_failed: "Usafirishaji haukufanikiwa",
  },

  track: {
    invalidPhone: "Weka namba ya simu ya Tanzania, kwa mfano 0712 884 210.",
    unavailable: "Hatukuweza kutafuta agizo sasa. Tafadhali jaribu tena baada ya muda mfupi.",
    eyebrow: "Ufuatiliaji wa agizo",
    title: "Fuatilia agizo lako",
    subtitle: "Weka namba ya agizo na namba ya simu uliyotumia kuagiza.",
    orderNumber: "Namba ya agizo",
    orderNumberPlaceholder: "JU-10428",
    phone: "Namba ya simu",
    phonePlaceholder: "07XX XXX XXX",
    phoneHelp: "Namba ile ile uliyotumia ulipoweka agizo.",
    submit: "Fuatilia agizo",
    notConnected:
      "Ufuatiliaji wa agizo bado haujaunganishwa — huu ni muonekano wa awali. Maagizo yakianza, hali yako itaonekana hapa hapa.",
    stagesTitle: "Maana ya kila hatua",
    stage1: "Agizo limepokelewa",
    stage1Note: "Tumepokea agizo lako na eneo lako la usafirishaji.",
    stage2: "Linaandaliwa",
    stage2Note: "Bidhaa zako zinachukuliwa na kufungashwa.",
    stage3: "Linasafirishwa",
    stage3Note: "Linakuja kwako pamoja na muda wake wa kufika.",
    stage4: "Limefikishwa na kulipwa",
    stage4Note: "Lipa kwa fedha taslimu au kwa simu linapowasili.",
    helpText: "Huipati namba ya agizo lako? Timu yetu inaweza kukutafutia.",
    helpCta: "Uliza kwenye WhatsApp",
    backToShopping: "Rudi kununua",
    resultTitle: "Agizo {order}",
    placedOn: "Liliwekwa",
    status: "Hali",
    itemsTitle: "Ulichoagiza",
    totalLabel: "Jumla",
    deliveryLabel: "Tunafikisha",
    notFound: "Hatukupata agizo lenye namba hiyo na namba hiyo ya simu.",
    checking: "Tunatafuta agizo lako…",
    another: "Fuatilia agizo lingine",
  },

  contact: {
    title: "Ongea nasi",
    subtitle: "Una swali kuhusu bidhaa, eneo la usafirishaji au agizo lako? Pata mawasiliano yetu hapa.",
    callBody: "Ongea na timu yetu kuhusu agizo au usafirishaji.",
    pendingTitle: "Mawasiliano yatapatikana hivi karibuni",
    pendingBody: "Mawasiliano yetu bado hayajaorodheshwa. Unaweza kufuatilia agizo kwa kutumia namba ya agizo na namba yako ya simu.",
    whatsappTitle: "WhatsApp",
    whatsappBody: "Njia ya haraka zaidi kutufikia kuhusu agizo au eneo la usafirishaji.",
    whatsappCta: "Fungua WhatsApp",
    callTitle: "Tupigie simu",
    emailTitle: "Barua pepe",
    emailBody: "Kwa ankara, maagizo makubwa na chochote kinachohitaji kumbukumbu.",
    areaTitle: "Tunapofikisha",
    areaBody: "Jojo Usafi inafikisha katika {area}. Chagua eneo lako unapokamilisha agizo ili kuona upatikanaji na gharama ya usafirishaji.",
  },

  notFound: {
  "title": "Ukurasa haukupatikana",
  "body": "Huenda kiungo kimebadilika. Tukusaidie kupata unachohitaji.",
  "cta": "Rudi dukani"
},
  recovery: {
  "pause": "Subiri kidogo",
  "title": "Ukurasa haujapakia",
  "body": "Jaribu tena, au rudi mwanzo kuendelea kununua.",
  "retry": "Jaribu tena",
  "home": "Rudi mwanzo",
  "contact": "Unahitaji msaada? Wasiliana nasi",
  "browse": "Tafuta bidhaa unazohitaji",
  "adminTitle": "Ukurasa haujapakia",
  "adminBody": "Jaribu tena kupakia taarifa za sasa.",
  "adminMissingTitle": "Ukurasa haukupatikana",
  "adminMissingBody": "Huenda kiungo kimepitwa na wakati au taarifa hizi hazipo tena.",
  "adminHome": "Rudi kwenye muhtasari"
},

  support: {
    ariaLabel: "Ongea na huduma kwa wateja ya Jojo Usafi kwenye WhatsApp",
    message: "Habari Jojo Usafi, ninahitaji msaada.",
    questionMessage: "Habari Jojo Usafi, nina swali.",
    orderHelpMessage: "Habari Jojo Usafi, ninahitaji msaada kuhusu agizo.",
    trackHelpMessage: "Habari Jojo Usafi, ninahitaji msaada kufuatilia agizo langu.",
  },

  language: {
    switchLabel: "Badilisha lugha",
    chooserTitle: "Chagua lugha yako",
    chooserBody: "Karibu Jojo Usafi. Chagua lugha unayotaka kununulia.",
    chooserNote: "Unaweza kubadilisha hii wakati wowote kwenye menyu.",
    continueEnglish: "Continue in English",
    continueSwahili: "Endelea kwa Kiswahili",
    current: "Lugha",
  },

  skipToContent: "Rukia kwenda kwenye maudhui",
};
