/* Interface wording. Taken from src/lib/i18n/dictionaries (en.ts, sw.ts),
   src/components/home/showroom-copy.ts and src/lib/catalogue/category-labels.ts.
   Lines marked `// new` are new wording for this design and need review. */
const STR = {
  en: {
    home: "Home", shop: "Shop", cart: "Cart", help: "Help", menu: "Menu",
    searchPh: "Search products...", searchLabel: "Search Products", clearSearch: "Clear Search", close: "Close",
    homeLabel: "Jojo Usafi Home", announcements: ["Delivery across selected Dar es Salaam areas", "Lipa ukipokea — pay when your order arrives"],
    heroLabel: "Household & Personal Care", heroLines: ["Everyday cleaning,", "made easy."],
    heroBody: "Laundry, kitchen, washroom and personal care essentials from the EcoPlus family, delivered across selected Dar es Salaam areas.",
    shopAll: "Shop All Products", viewProduct: "View Product", onStand: "On The Stand",
    proofPay: "Pay On Delivery", proofGenuine: "Genuine Products", proofDelivered: "Delivered In Dar",
    featured: "Featured Products", featuredTitle: "A Curated Shelf.", viewAll: "View All",
    byCategory: "Shop By Category", needs: "Shop By Need", needsTitle: "Start With The Job, Not The Aisle.",
    needCards: [
      ["laundry", "laundry-care", "Wash, Soften, Hang, Done.", "Ozone · Tashu", "Shop Laundry"],
      ["kitchen", "kitchen", "Dishwashing & Degreasing", "Chap Chap", "Shop Kitchen"],
      ["washroom", "washroom-and-surface-care", "Toilets, Tiles & Surfaces", "Quack · Zero Stain", "Shop Washroom"],
      ["housekeeping", "housekeeping", "Floors, Walls, Everything", "Flax · Multix", "Shop Housekeeping"],
      ["personal", "personal-care", "Handwash & Hygiene", "Softi · Bubbles", "Shop Personal Care"],
    ],
    cardOf: "Card {n} Of {total}",
    brandFamily: "The EcoPlus Family Of Brands",
    inAction: "Featured In Action", surfexTitle: "See Surfex In Action.",
    surfexBody: "Everyday kitchen messes need more than a quick wipe. Surfex helps clean and sanitize hard household surfaces, including counters, prep areas and everyday touchpoints.",
    viewSurfex: "View Surfex", playVideo: "Play Video", surfexVideo: "Surfex Surface Cleaner Demonstration",
    ordering: "How Ordering Works", orderingTitle: "From Your Cart To Your Doorstep.", step: "Step",
    steps: [["Browse", "Shop by need or search the full EcoPlus range."], ["Add To Cart", "Choose a size and variant on the product page."], ["Confirm Order", "Enter your name, phone and delivery details."], ["Delivery", "We deliver across selected Dar es Salaam areas."], ["Pay On Arrival", "Lipa ukipokea — pay once it is in your hands."]],
    footerBlurb: "Household cleaning and personal care essentials, delivered across selected Dar es Salaam areas. Order online, pay when it arrives.",
    allProducts: "All Products", trackOrder: "Track Order", trackYour: "Track Your Order", contactUs: "Contact Us", rights: "© 2026 Jojo Usafi. All rights reserved.",
    cats: { "laundry-care": "Laundry Care", kitchen: "Kitchen", "washroom-and-surface-care": "Washroom", housekeeping: "Housekeeping", "personal-care": "Personal Care", "vehicle-care": "Vehicle Care" },
    blurbs: { "laundry-care": "Liquid detergents and fabric softeners for machine and hand wash.", kitchen: "Dishwashing liquids and degreasers.", "washroom-and-surface-care": "Toilet cleaners, tile cleaners and surface care.", housekeeping: "Multipurpose detergents, dishwashing and floor care.", "personal-care": "Shower gels, handwash and everyday body care.", "vehicle-care": "Shampoo for washing cars and bikes." },
    filters: "Filter & Sort", filter: "Filter", category: "Category", brand: "Brand", sortLabel: "Sort Products",
    sorts: { best: "Best Sellers First", low: "Price: Low To High", high: "Price: High To Low", az: "Alphabetical (A–Z)" },
    showMany: "Show {count} Products", showOne: "Show {count} Product", clear: "Clear", allBrands: "Show All Brands", // allBrands new
    countMany: "{count} Products", countOne: "{count} Product",
    rangeOf: "{from}–{to} of {total}", perPage: "Products Per Page", nPerPage: "{n} per page", perRow: "Products Per Row", nPerRow: "{n} per row", // new (paging)
    pages: "Pages", page: "Page {n}", prevPage: "Previous", nextPage: "Next", prevPageAria: "Previous page", nextPageAria: "Next page", // new (paging)
    bestSellers: "Best Sellers", moreProducts: "More Products", bestSeller: "Best Seller",
    resultsFor: "Results For “{q}”", // new (S20)
    emptyTitle: "No Match For “{q}”", emptyBody: "We could not find a product for that. Try another search, or browse the full shelf.", emptyCta: "Browse All Products",
    addToCart: "Add To Cart", add: "Add", addAria: "Add {name} to cart", soldOut: "Sold Out", outOfStock: "Out Of Stock",
    viewCart: "View Cart", viewCartWithCount: "View Cart · {items}", // the site's own wording (dictionaries/en.ts)
    onlyLeft: "Only {count} left", inStock: "In Stock", inCart: "{count} In Cart", chooseSize: "Choose A Size",
    leftShort: "{count} left", // the narrow card's stock tag (storefront-en.ts product.leftShort)
    quantity: "Quantity", decrease: "Decrease Quantity", increase: "Increase Quantity", remove: "Remove {name} from cart",
    backTo: "Back To {category}", zoomPhoto: "Zoom Photo", closePhoto: "Close Photo", pinch: "Pinch to zoom", photoOf: "Photo {n} Of {total}", // pinch, photoOf new
    promiseDelivery: "Delivered across selected Dar es Salaam areas", promisePay: "Lipa ukipokea — pay when it arrives", promiseGenuine: "Genuine stock, sealed from the manufacturer",
    feeNote: "Delivery is calculated at checkout, based on your area in Dar es Salaam.",
    description: "Description", noDescription: "The shop has not added a description for this product yet. This space shows it when it does.", // noDescription new
    details: "Product Details", packSize: "Pack Size", packType: "Pack Type", goesWith: "Goes Well With",
    returnsTitle: "Returns And Refunds", returns: ["If an unopened, unused item arrives damaged or is not what you ordered, tell the shop within 24 hours of delivery. We will replace that item or refund it.", "We cannot take back cleaning products that have been opened or used, unless they are faulty.", "Refunds go back the same way you paid."],
    popular: "Popular Searches", recent: "Recent Searches", seeAll: "See All {count} Results", seeOne: "See {count} Result", none: "No Match For “{q}”",
    language: "Language", langName: "English", chooserTitle: "Choose Your Language", chooserNote: "Change it later in the menu.", continueEnglish: "Continue In English", continueSwahili: "Endelea Kwa Kiswahili",
    yourCart: "Your Cart", itemsOne: "{count} item", itemsMany: "{count} items", subtotal: "Subtotal", checkout: "Checkout", viewFullCart: "View Full Cart",
    emptyCartTitle: "Your Cart Is Empty", emptyCartBody: "Add a few essentials and they will show up here.", startShopping: "Start Shopping", continueShopping: "Continue Shopping",
    orderSummary: "Order Summary", deliveryRow: "Delivery", calculated: "Calculated at checkout", totalSoFar: "Total So Far", each: "each", alsoNeed: "You May Also Need",
    checkoutTitle: "Checkout", yourDetails: "Your Details", deliveryStep: "Delivery", payment: "Payment",
    fullName: "Full Name", fullNamePh: "Your full name", phone: "Phone Number", phonePh: "07XX XXX XXX", phoneHelp: "We call or message this number to confirm your delivery.",
    invalidPhone: "Enter a Tanzanian mobile number, for example 0712 884 210.", nameNeeded: "Enter your name so the rider knows who to ask for.", // nameNeeded new
    email: "Email Address", emailPh: "you@example.com", required: "Required", optional: "Optional",
    remember: "Remember My Details On This Phone", rememberHint: "Saved only on this phone and never sent to us. Untick it and your details are forgotten.",
    zone: "Delivery Area", zoneChoose: "Choose Your Area", directions: "Street And Directions", directionsPh: "Street, building, landmark near you",
    notes: "Delivery Notes", notesPh: "Gate colour, floor, best time to call", preferredTime: "Preferred Delivery Time", noPreference: "No Preference", morning: "Morning", afternoon: "Afternoon", evening: "Evening",
    toDelivery: "Continue To Delivery", toPayment: "Continue To Payment", chooseAreaBar: "Choose Your Area To See Delivery", edit: "Edit",
    payHow: "How Would You Like To Pay?", cash: "Cash On Delivery", cashNote: "Pay the rider in cash when your order arrives.", digital: "Pay Digitally On Delivery", digitalNote: "Pay by mobile money when your order arrives.",
    total: "Total", placeOrder: "Place Order — {total}", plusDelivery: "+ Delivery",
    received: "Order Received", thanks: "Thank you, {name}. We will call {phone} to confirm.", orderNumber: "Your Order Number", keepSafe: "Keep this number — you will need it to track your order.",
    copy: "Copy", copied: "Copied", items: "What You Ordered", deliveringTo: "Delivering To", payingBy: "Paying By", trackThis: "Track This Order", keepShopping: "Keep Shopping",
    trackTitle: "Track Your Order", trackSub: "Enter your order number and the phone number you ordered with.", orderNo: "Order Number", orderNoHelp: "It starts with JU- and is shown on your order confirmation.", sameNumber: "The same number you used when placing the order.",
    trackSubmit: "Track Order", stagesTitle: "What The Stages Mean", status: "Status", placed: "Placed", another: "Track Another Order",
    stages: [["Order Received", "We have your order and your delivery area."], ["Being Prepared", "Your items are picked and packed."], ["Out For Delivery", "On its way to you within the agreed delivery window."], ["Delivered & Paid", "Your order has arrived and payment is complete."]],
    needHelp: "Need Help?", askWhatsapp: "Ask On WhatsApp",
    talk: "Talk To Us", talkSub: "Questions about a product, a delivery area or an existing order? Find our contact details here.",
    whatsapp: "WhatsApp", whatsappBody: "Fastest way to reach us about an order or a delivery area.", callUs: "Call Us", callBody: "Speak to our team about an order or delivery.", emailTitle: "Email", emailBody: "For invoices, bulk orders and anything that needs a paper trail.",
    report: "Report A Problem With Your Order", reportHelp: "Use the phone number you ordered with. This form accepts orders placed in the last 14 days. For returns, report damage or a wrong item within 24 hours of delivery.",
    whatWrong: "What Went Wrong?", problems: ["Damaged Item", "Wrong Item", "Missing Item", "Something Else"], reportDetails: "Details (Up To 1,000 Characters)", sendReport: "Send Report",
    reportSent: "Report submitted. For privacy, we cannot confirm a match here. The shop can review up to three reports per order per day if the details match.",
    whereDeliver: "Where We Deliver", whereBody: "Jojo Usafi delivers across selected Dar es Salaam areas. Choose your area at checkout to see availability and the delivery fee.",
    sample: "Sample", sampleData: "Sample — local test data", // new
    added: "Added To Cart",
  },
  sw: {
    home: "Mwanzo", shop: "Duka", cart: "Kikapu", help: "Msaada", menu: "Menyu",
    searchPh: "Tafuta bidhaa…", searchLabel: "Tafuta Bidhaa", clearSearch: "Futa Utafutaji", close: "Funga",
    homeLabel: "Mwanzo Wa Jojo Usafi", announcements: ["Tunafikisha katika maeneo teule ya Dar es Salaam", "Lipa ukipokea — lipa agizo lako linapowasili"],
    heroLabel: "Bidhaa Za Nyumbani Na Za Kujitunza", heroLines: ["Usafi wa kila siku,", "kwa urahisi."],
    heroBody: "Bidhaa za kufulia, jikoni, bafuni na za kujitunza kutoka familia ya EcoPlus. Tunazifikisha katika maeneo teule ya Dar es Salaam.",
    shopAll: "Nunua Bidhaa Zote", viewProduct: "Tazama Bidhaa", onStand: "Bidhaa Kwenye Jukwaa",
    proofPay: "Lipa Unapopokea", proofGenuine: "Bidhaa Halisi", proofDelivered: "Zinaletwa Dar",
    featured: "Bidhaa Zilizochaguliwa", featuredTitle: "Bidhaa Tulizokuchagulia.", viewAll: "Ona Zote",
    byCategory: "Nunua Kwa Aina", needs: "Nunua Kulingana Na Hitaji", needsTitle: "Anza Na Kazi Unayotaka Kufanya.",
    needCards: [
      ["laundry", "laundry-care", "Fua, Lainisha, Anika.", "Ozone · Tashu", "Nunua Za Kufulia"],
      ["kitchen", "kitchen", "Kuosha Vyombo Na Kuondoa Mafuta", "Chap Chap", "Nunua Za Jikoni"],
      ["washroom", "washroom-and-surface-care", "Vyoo, Vigae Na Sehemu Mbalimbali", "Quack · Zero Stain", "Nunua Za Bafuni"],
      ["housekeeping", "housekeeping", "Sakafu, Kuta Na Zaidi", "Flax · Multix", "Nunua Za Usafi Wa Nyumba"],
      ["personal", "personal-care", "Kunawa Mikono Na Usafi Wa Mwili", "Softi · Bubbles", "Nunua Za Kujitunza"],
    ],
    cardOf: "Kadi Ya {n} Kati Ya {total}",
    brandFamily: "Familia Ya Chapa Za EcoPlus",
    inAction: "Bidhaa Ikitumika", surfexTitle: "Ona Surfex Ikitumika.",
    surfexBody: "Uchafu wa kila siku jikoni unahitaji zaidi ya kufuta haraka. Surfex husaidia kusafisha na kutakasa sehemu ngumu za nyumbani, zikiwemo kaunta, maeneo ya kuandalia chakula na sehemu zinazoguswa mara kwa mara.",
    viewSurfex: "Tazama Surfex", playVideo: "Cheza Video", surfexVideo: "Video Ya Matumizi Ya Surfex", // playVideo new
    ordering: "Jinsi Ya Kuagiza", orderingTitle: "Kutoka Kikapuni Hadi Mlangoni Kwako.", step: "Hatua",
    steps: [["Tazama Bidhaa", "Chagua kwa hitaji au tafuta bidhaa kwenye orodha ya EcoPlus."], ["Weka Kikapuni", "Chagua ukubwa na aina kwenye ukurasa wa bidhaa."], ["Thibitisha Agizo", "Weka jina, simu na maelezo ya usafirishaji."], ["Usafirishaji", "Tunafikisha bidhaa katika maeneo teule ya Dar es Salaam."], ["Lipa Ukipokea", "Lipa baada ya agizo kukufikia."]],
    footerBlurb: "Bidhaa za usafi wa nyumbani na utunzaji wa mwili, zinaletwa katika maeneo teule ya Dar es Salaam. Agiza mtandaoni, lipa zinapowasili.",
    allProducts: "Bidhaa Zote", trackOrder: "Fuatilia Agizo", trackYour: "Fuatilia Agizo Lako", contactUs: "Wasiliana Nasi", rights: "© 2026 Jojo Usafi. Haki zote zimehifadhiwa.",
    cats: { "laundry-care": "Kufulia", kitchen: "Jikoni", "washroom-and-surface-care": "Bafuni", housekeeping: "Usafi Wa Nyumba", "personal-care": "Kujitunza", "vehicle-care": "Usafi Wa Magari" },
    blurbs: { "laundry-care": "Sabuni za maji na vilainisha nguo kwa kufua kwa mashine na kwa mkono.", kitchen: "Sabuni za kuosha vyombo na za kuondoa mafuta.", "washroom-and-surface-care": "Visafishaji vya choo, vigae na sehemu mbalimbali.", housekeeping: "Sabuni za matumizi mengi, za kuosha vyombo na za kusafisha sakafu.", "personal-care": "Jeli za kuoga, sabuni za kunawa mikono na bidhaa za kila siku za mwili.", "vehicle-care": "Shampoo ya kuosha magari na pikipiki." },
    filters: "Chuja Na Panga", filter: "Chuja", category: "Kategoria", brand: "Chapa", sortLabel: "Panga Bidhaa", // filter new
    sorts: { best: "Zinazouzwa Zaidi Kwanza", low: "Bei: Chini Kwenda Juu", high: "Bei: Juu Kwenda Chini", az: "Kialfabeti (A–Z)" },
    showMany: "Onyesha Bidhaa {count}", showOne: "Onyesha Bidhaa {count}", clear: "Futa", allBrands: "Onyesha Chapa Zote", // allBrands new
    countMany: "Bidhaa {count}", countOne: "Bidhaa {count}",
    rangeOf: "{from}–{to} kati ya {total}", perPage: "Bidhaa Kwa Ukurasa", nPerPage: "{n} kwa ukurasa", perRow: "Bidhaa Kwa Mstari", nPerRow: "{n} kwa mstari", // new (paging)
    pages: "Kurasa", page: "Ukurasa {n}", prevPage: "Iliyotangulia", nextPage: "Inayofuata", prevPageAria: "Ukurasa uliotangulia", nextPageAria: "Ukurasa unaofuata", // new (paging)
    bestSellers: "Zinazouzwa Zaidi", moreProducts: "Bidhaa Zaidi", bestSeller: "Inayouzwa Zaidi",
    resultsFor: "Matokeo Ya “{q}”", // new
    emptyTitle: "Hakuna Matokeo Ya “{q}”", emptyBody: "Hatukupata bidhaa kwa hilo. Jaribu utafutaji mwingine, au vinjari rafu nzima.", emptyCta: "Vinjari Bidhaa Zote",
    addToCart: "Weka Kikapuni", add: "Weka", addAria: "Weka {name} kikapuni", soldOut: "Imeisha", outOfStock: "Haipatikani", // add new (short form)
    viewCart: "Ona Kikapu", viewCartWithCount: "Ona Kikapu · {items}", // the site's own wording (dictionaries/sw.ts)
    onlyLeft: "Zimebaki {count} tu", inStock: "Inapatikana", inCart: "{count} Kikapuni", chooseSize: "Chagua Ukubwa",
    leftShort: "Zipo {count}", // the narrow card's stock tag (storefront-sw.ts product.leftShort)
    quantity: "Idadi", decrease: "Punguza Idadi", increase: "Ongeza Idadi", remove: "Ondoa {name} kikapuni",
    backTo: "Rudi Kwenye {category}", zoomPhoto: "Kuza Picha", closePhoto: "Funga Picha", pinch: "Tumia vidole viwili kukuza", photoOf: "Picha {n} Kati Ya {total}", // new
    promiseDelivery: "Inafikishwa katika maeneo teule ya Dar es Salaam", promisePay: "Lipa ukipokea — lipa inapowasili", promiseGenuine: "Bidhaa halisi, zimefungwa kutoka kiwandani",
    feeNote: "Gharama ya usafirishaji inahesabiwa unapokamilisha agizo, kulingana na eneo lako Dar es Salaam.",
    description: "Maelezo", noDescription: "Duka bado halijaweka maelezo ya bidhaa hii. Yataonekana hapa yakiwekwa.", // new
    details: "Taarifa Za Bidhaa", packSize: "Ukubwa", packType: "Aina Ya Kifungashio", goesWith: "Huenda Pamoja Na", // packType new
    returnsTitle: "Kurudisha Bidhaa Na Kurejeshewa Pesa", returns: ["Bidhaa isiyofunguliwa wala kutumika ikifika imeharibika au si uliyoagiza, liambie duka ndani ya saa 24 baada ya kuletewa. Tutakubadilishia bidhaa hiyo au kukurejeshea pesa zake.", "Hatupokei bidhaa za usafi zilizofunguliwa au kutumika, isipokuwa zikiwa na hitilafu.", "Pesa hurejeshwa kwa njia ile ile uliyolipa."],
    popular: "Utafutaji Maarufu", recent: "Utafutaji Wa Hivi Karibuni", seeAll: "Ona Matokeo Yote {count}", seeOne: "Ona Tokeo {count}", none: "Hakuna Matokeo Ya “{q}”",
    language: "Lugha", langName: "Kiswahili", chooserTitle: "Chagua Lugha Yako", chooserNote: "Badilisha baadaye kwenye menyu.", continueEnglish: "Continue In English", continueSwahili: "Endelea Kwa Kiswahili",
    yourCart: "Kikapu Chako", itemsOne: "Bidhaa {count}", itemsMany: "Bidhaa {count}", subtotal: "Jumla Ndogo", checkout: "Kamilisha Agizo", viewFullCart: "Ona Kikapu Kizima",
    emptyCartTitle: "Kikapu Chako Ni Kitupu", emptyCartBody: "Ongeza bidhaa chache nazo zitaonekana hapa.", startShopping: "Anza Kununua", continueShopping: "Endelea Kununua",
    orderSummary: "Muhtasari Wa Agizo", deliveryRow: "Usafirishaji", calculated: "Itahesabiwa unapokamilisha agizo", totalSoFar: "Jumla Hadi Sasa", each: "kila moja", alsoNeed: "Unaweza Pia Kuhitaji",
    checkoutTitle: "Kamilisha Agizo", yourDetails: "Taarifa Zako", deliveryStep: "Usafirishaji", payment: "Malipo",
    fullName: "Jina Kamili", fullNamePh: "Jina lako", phone: "Namba Ya Simu", phonePh: "07XX XXX XXX", phoneHelp: "Tunapiga simu au kutuma ujumbe kwenye namba hii kuthibitisha usafirishaji wako.",
    invalidPhone: "Weka namba ya simu ya Tanzania, kwa mfano 0712 884 210.", nameNeeded: "Weka jina lako ili dereva ajue amuulize nani.", // new
    email: "Barua Pepe", emailPh: "wewe@mfano.com", required: "Inahitajika", optional: "Si Lazima",
    remember: "Kumbuka Taarifa Zangu Kwenye Simu Hii", rememberHint: "Zinahifadhiwa kwenye simu hii tu na hazitumwi kwetu. Ondoa tiki nazo zitasahaulika.",
    zone: "Eneo La Usafirishaji", zoneChoose: "Chagua Eneo Lako", directions: "Mtaa Na Maelekezo", directionsPh: "Mtaa, jengo, alama iliyo karibu nawe",
    notes: "Maelezo Ya Usafirishaji", notesPh: "Rangi ya geti, ghorofa, muda mzuri wa kupiga simu", preferredTime: "Muda Unaopendelea Wa Kuletewa", noPreference: "Wakati Wowote", morning: "Asubuhi", afternoon: "Mchana", evening: "Jioni",
    toDelivery: "Endelea Kwa Usafirishaji", toPayment: "Endelea Kwa Malipo", chooseAreaBar: "Chagua Eneo Lako Kuona Usafirishaji", edit: "Badilisha",
    payHow: "Ungependa Kulipa Vipi?", cash: "Lipa Fedha Taslimu Ukipokea", cashNote: "Mlipe dereva fedha taslimu agizo lako linapowasili.", digital: "Lipa Kwa Simu Ukipokea", digitalNote: "Lipa kwa fedha za simu agizo lako linapowasili.",
    total: "Jumla", placeOrder: "Weka Agizo — {total}", plusDelivery: "+ Usafirishaji",
    received: "Agizo Limepokelewa", thanks: "Asante, {name}. Tutakupigia simu {phone} kuthibitisha.", orderNumber: "Namba Ya Agizo Lako", keepSafe: "Hifadhi namba hii — utaihitaji kufuatilia agizo lako.",
    copy: "Nakili", copied: "Imenakiliwa", items: "Ulichoagiza", deliveringTo: "Tunafikisha", payingBy: "Unalipa Kwa", trackThis: "Fuatilia Agizo Hili", keepShopping: "Endelea Kununua",
    trackTitle: "Fuatilia Agizo Lako", trackSub: "Weka namba ya agizo na namba ya simu uliyotumia kuagiza.", orderNo: "Namba Ya Agizo", orderNoHelp: "Inaanza na JU- na ipo kwenye uthibitisho wa agizo lako.", sameNumber: "Namba ile ile uliyotumia ulipoweka agizo.",
    trackSubmit: "Fuatilia Agizo", stagesTitle: "Maana Ya Kila Hatua", status: "Hali", placed: "Liliwekwa", another: "Fuatilia Agizo Lingine",
    stages: [["Agizo Limepokelewa", "Tumepokea agizo lako na eneo lako la usafirishaji."], ["Linaandaliwa", "Bidhaa zako zinachukuliwa na kufungashwa."], ["Linasafirishwa", "Liko njiani kuletwa kwako ndani ya muda uliopangwa."], ["Limefikishwa Na Kulipwa", "Agizo lako limefika na malipo yamekamilika."]],
    needHelp: "Unahitaji Msaada?", askWhatsapp: "Uliza Kwenye WhatsApp",
    talk: "Ongea Nasi", talkSub: "Una swali kuhusu bidhaa, eneo la usafirishaji au agizo lako? Pata mawasiliano yetu hapa.",
    whatsapp: "WhatsApp", whatsappBody: "Njia ya haraka zaidi kutufikia kuhusu agizo au eneo la usafirishaji.", callUs: "Tupigie Simu", callBody: "Ongea na timu yetu kuhusu agizo au usafirishaji.", emailTitle: "Barua Pepe", emailBody: "Kwa ankara, maagizo makubwa na chochote kinachohitaji kumbukumbu.",
    report: "Ripoti Tatizo La Agizo Lako", reportHelp: "Tumia namba ya simu uliyotumia kuagiza. Fomu hii ni kwa maagizo ya siku 14 zilizopita. Kwa marejesho, ripoti bidhaa iliyoharibika au isiyo sahihi ndani ya saa 24 baada ya kuletewa.",
    whatWrong: "Tatizo Ni Lipi?", problems: ["Bidhaa Imeharibika", "Nimeletewa Bidhaa Tofauti", "Bidhaa Imepungua", "Tatizo Jingine"], reportDetails: "Maelezo (Hadi Herufi 1,000)", sendReport: "Tuma Taarifa",
    reportSent: "Taarifa imetumwa. Kwa usiri, hatuthibitishi hapa kama taarifa zinafanana na agizo. Zikilingana, duka linaweza kupitia hadi taarifa tatu kwa agizo moja kwa siku.",
    whereDeliver: "Tunapofikisha", whereBody: "Jojo Usafi inafikisha katika maeneo teule ya Dar es Salaam. Chagua eneo lako unapokamilisha agizo ili kuona upatikanaji na gharama ya usafirishaji.",
    sample: "Mfano", sampleData: "Mfano — data ya majaribio", // new
    added: "Imeongezwa Kwenye Kikapu",
  },
};
