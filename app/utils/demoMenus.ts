export interface DemoShowcaseCard {
  id: string;
  slug: string;
  categoryKey: string;
  nameKey: string;
  accentColor: string;
  icon: string;
  coverImage: string;
}

export interface DemoMenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  old_price?: number;
  prices?: Record<string, number>;
  image: string;
  available: boolean;
}

export interface DemoRestaurantProfile {
  id: string;
  user_id: string;
  slug: string;
  business_type: "products" | "services";
  business_name: string;
  primary_color: string;
  logo: string;
  is_active: boolean;
  is_builtin_demo: boolean;
  bio_hub_enabled: boolean;
  whatsapp_ordering_enabled: boolean;
  cashier_ordering_enabled: boolean;
  show_table_number: boolean;
  show_queue_number: boolean;
  show_phone_number: boolean;
  whatsapp_number: string;
  payment_methods_allowed: string;
  vodafone_cash_number: string;
  instapay_account: string;
  announcement_enabled: boolean;
  announcement_text: string;
  categories: string[];
  delivery_areas: Array<{ name: string; price: number }>;
  plan_id: string;
  plans: {
    id: string;
    allow_whatsapp_orders: boolean;
    allow_bio_hub: boolean;
  };
  menu_items: DemoMenuItem[];
}

export const DEMO_SHOWCASES: DemoShowcaseCard[] = [
  {
    id: "restaurant",
    slug: "demo-restaurant",
    categoryKey: "use_cases.demos.restaurant_cat",
    nameKey: "use_cases.demos.restaurant_name",
    accentColor: "#ea580c",
    icon: "fire",
    coverImage: "/demos/restaurant.jpg",
  },
  {
    id: "cafe",
    slug: "demo-cafe",
    categoryKey: "use_cases.demos.cafe_cat",
    nameKey: "use_cases.demos.cafe_name",
    accentColor: "#92400e",
    icon: "star",
    coverImage: "/demos/cafe.jpg",
  },
  {
    id: "bakery",
    slug: "demo-bakery",
    categoryKey: "use_cases.demos.bakery_cat",
    nameKey: "use_cases.demos.bakery_name",
    accentColor: "#d97706",
    icon: "sparkles",
    coverImage: "/demos/bakery.jpg",
  },
  {
    id: "kitchen",
    slug: "demo-kitchen",
    categoryKey: "use_cases.demos.kitchen_cat",
    nameKey: "use_cases.demos.kitchen_name",
    accentColor: "#dc2626",
    icon: "food",
    coverImage: "/demos/kitchen.jpg",
  },
  {
    id: "market",
    slug: "demo-market",
    categoryKey: "use_cases.demos.market_cat",
    nameKey: "use_cases.demos.market_name",
    accentColor: "#2563eb",
    icon: "cart",
    coverImage: "/demos/market.jpg",
  },
  {
    id: "store",
    slug: "demo-store",
    categoryKey: "use_cases.demos.store_cat",
    nameKey: "use_cases.demos.store_name",
    accentColor: "#7c3aed",
    icon: "store",
    coverImage: "/demos/store.jpg",
  },
  {
    id: "salon",
    slug: "demo-salon",
    categoryKey: "use_cases.demos.salon_cat",
    nameKey: "use_cases.demos.salon_name",
    accentColor: "#db2777",
    icon: "heart",
    coverImage: "/demos/salon.jpg",
  },
  {
    id: "services",
    slug: "demo-services",
    categoryKey: "use_cases.demos.services_cat",
    nameKey: "use_cases.demos.services_name",
    accentColor: "#0d9488",
    icon: "briefcase",
    coverImage: "/demos/services.jpg",
  },
];

interface LocalizedDemoItemSeed {
  ar: [string, string];
  en: [string, string];
  catIndex: number;
  price: number;
  oldPrice?: number;
  prices?: { ar: Record<string, number>; en: Record<string, number> };
  image: string;
}

interface DemoTemplate {
  nameAr: string;
  nameEn: string;
  bannerAr: string;
  bannerEn: string;
  categoriesAr: string[];
  categoriesEn: string[];
  items: LocalizedDemoItemSeed[];
}

const DEMO_TEMPLATES: Record<string, DemoTemplate> = {
  "demo-restaurant": {
    nameAr: "مشويات الزعيم",
    nameEn: "El-Zaeem Grills",
    bannerAr: "عرض العائلة اليوم: خصم خاص على صينية المشويات المشكلة",
    bannerEn: "Today's family offer: special discount on mixed grill platter",
    categoriesAr: ["مشويات على الفحم", "طواجن وسندوتشات", "سلطات ومشروبات"],
    categoriesEn: ["Charcoal Grills", "Tagines & Sandwiches", "Salads & Drinks"],
    items: [
      {
        ar: ["صينية مشويات مشكلة", "كفتة، شيش طاووق، ريش، وأرز بسمتي بالخلطة"],
        en: ["Mixed Grill Platter", "Kofta, shish tawook, lamb chops & spiced rice"],
        catIndex: 0,
        price: 420,
        oldPrice: 490,
        image: "/demos/restaurant.jpg",
      },
      {
        ar: ["كفتة ضاني على الفحم", "متبلة على الطريقة الشرقية مع طحينة وسلطة"],
        en: ["Grilled Lamb Kofta", "Charcoal-grilled with tahini & fresh salad"],
        catIndex: 0,
        price: 185,
        prices: {
          ar: { "ربع كيلو": 185, "نصف كيلو": 350, "كيلو": 680 },
          en: { "250g": 185, "500g": 350, "1kg": 680 },
        },
        image: "/demos/items/restaurant-kofta.jpg",
      },
      {
        ar: ["طاجن لحم بالبصل المكرمل", "لحم موزة طري مطهو في الفرن بالفخار"],
        en: ["Slow-Baked Beef Tagine", "Tender beef braised in caramelized onion sauce"],
        catIndex: 1,
        price: 230,
        image: "/demos/items/restaurant-tagine.jpg",
      },
      {
        ar: ["سلطة طحينة وحمص", "تُقدّم طازجة مع زيت الزيتون والكمون"],
        en: ["Tahini & Hummus Dip", "Freshly whipped with olive oil & cumin"],
        catIndex: 2,
        price: 45,
        image: "/demos/items/restaurant-tahini.jpg",
      },
    ],
  },
  "demo-cafe": {
    nameAr: "محمصة رُواق",
    nameEn: "Rawaaq Roastery",
    bannerAr: "خصم 20% على جميع مشروبات الصباح حتى الساعة 12 ظهراً",
    bannerEn: "20% off all morning coffee drinks before 12 PM",
    categoriesAr: ["قهوة ساخنة", "مشروبات مثلجة", "حلى ومخبوزات"],
    categoriesEn: ["Hot Coffee", "Iced Drinks", "Desserts & Bites"],
    items: [
      {
        ar: ["فلات وايت", "إسبريسو مزدوج محمص مع حليب مبخر ناعم"],
        en: ["Flat White", "Double specialty espresso with velvety microfoam"],
        catIndex: 0,
        price: 85,
        prices: {
          ar: { "وسط": 85, "كبير": 105 },
          en: { Medium: 85, Large: 105 },
        },
        image: "/demos/cafe.jpg",
      },
      {
        ar: ["كيك شوكولاتة بلجيكية", "طبقات كاكاو غنية مع صوص شوكولاتة داكنة"],
        en: ["Belgian Chocolate Cake", "Rich cocoa layers with dark chocolate ganache"],
        catIndex: 2,
        price: 145,
        image: "/demos/items/cafe-cheesecake.jpg",
      },
      {
        ar: ["حبوب قهوة مختصة محمصة", "محمصة طازجة بنكهات الشوكولاتة والمكسرات (250 جم)"],
        en: ["Roasted Specialty Beans", "Freshly roasted single-origin beans with chocolate notes"],
        catIndex: 0,
        price: 290,
        image: "/demos/items/cafe-turkish.jpg",
      },
      {
        ar: ["دبل إسبريسو مختص", "استخلاص مثالي بكريمة غنية ومذاق مركز"],
        en: ["Double Specialty Espresso", "Balanced extraction with rich golden crema"],
        catIndex: 0,
        price: 65,
        oldPrice: 80,
        image: "/demos/cafe.jpg",
      },
      {
        ar: ["آيس لاتيه كراميل", "إسبريسو محمص مع حليب بارد وصوص كراميل مملح"],
        en: ["Iced Caramel Latte", "Chilled double espresso over cold milk and salted caramel"],
        catIndex: 1,
        price: 95,
        image: "/demos/items/cafe-iced-latte.jpg",
      },
      {
        ar: ["سبانش آيس لاتيه", "قهوة مختصة باردة مع حليب مكثف محلى وثلج"],
        en: ["Iced Spanish Latte", "Chilled specialty coffee blended with condensed milk over ice"],
        catIndex: 1,
        price: 105,
        oldPrice: 120,
        image: "/demos/items/cafe-iced-latte.jpg",
      },
    ],
  },
  "demo-bakery": {
    nameAr: "مخبز كَرم",
    nameEn: "Karam Patisserie",
    bannerAr: "مخبوزات طازجة تخرج من الفرن كل ساعة مع عروض البوكسات",
    bannerEn: "Freshly baked every hour with special box discounts",
    categoriesAr: ["كرواسون ومعجنات", "تورت وحلويات", "بوكسات التوفير"],
    categoriesEn: ["Croissants & Pastries", "Cakes & Sweets", "Value Boxes"],
    items: [
      {
        ar: ["بوكس 6 قطع مشكل", "تشكيلة كرواسون شوكولاتة ولوز وباتيه"],
        en: ["Assorted Box of 6", "Chocolate, almond & savory puff pastries"],
        catIndex: 2,
        price: 260,
        oldPrice: 320,
        image: "/demos/bakery.jpg",
      },
      {
        ar: ["كرواسون زبدة فرنسي", "مقرمش وهش محضر بالزبدة الطبيعية 100%"],
        en: ["French Butter Croissant", "Flaky golden pastry made with pure butter"],
        catIndex: 0,
        price: 55,
        image: "/demos/items/bakery-croissant.jpg",
      },
      {
        ar: ["تورتة فواكه وموس فانيليا", "مثالية للمناسبات وأعياد الميلاد"],
        en: ["Fresh Fruit Vanilla Cake", "Light sponge layered with vanilla cream & berries"],
        catIndex: 1,
        price: 420,
        prices: {
          ar: { "مقاس وسط": 420, "مقاس كبير": 590 },
          en: { Medium: 420, Large: 590 },
        },
        image: "/demos/items/bakery-cake.jpg",
      },
      {
        ar: ["سينابون رول بالكراميل", "مخبوز طازج بصوص الجبن الكريمي"],
        en: ["Caramel Cinnabon Roll", "Warm cinnamon roll with cream cheese glaze"],
        catIndex: 0,
        price: 85,
        image: "/demos/items/bakery-cinnabon.jpg",
      },
    ],
  },
  "demo-kitchen": {
    nameAr: "سُفرة هانم",
    nameEn: "Sofret Hanem",
    bannerAr: "أكل بيتي نظيف مطهو يومياً بالطلب — تجهيز وطلبات عزومات",
    bannerEn: "Fresh home-cooked meals made to order — family feasts ready",
    categoriesAr: ["أطباق رئيسية", "محاشي وطواجن", "وجبات موفرة"],
    categoriesEn: ["Home Mains", "Stuffed & Baked", "Family Meals"],
    items: [
      {
        ar: ["طاجن لحمة بيتي بالخضار", "لحم بقري طري مطهو ببطء مع صلصة طماطم وأعشاب طازجة"],
        en: ["Homemade Beef & Veggie Tagine", "Slow-braised tender beef simmered in herbs & tomato sauce"],
        catIndex: 1,
        price: 235,
        prices: {
          ar: { "فردي": 235, "عائلي": 450 },
          en: { Single: 235, Family: 450 },
        },
        image: "/demos/items/kitchen-bechamel.jpg",
      },
      {
        ar: ["سُفرة عزومة بيتي متكاملة", "تشكيلة محاشي وسلطات ومقبلات بيتي طازجة"],
        en: ["Family Feast Spread", "Freshly prepared home-cooked dishes & seasonal salads"],
        catIndex: 2,
        price: 240,
        oldPrice: 285,
        image: "/demos/kitchen.jpg",
      },
      {
        ar: ["طبق كبيبة ومقبلات بيتي", "كبيبة مقرمشة محضرة بالسمن البلدي والليمون"],
        en: ["Crispy Homemade Kibbeh Plate", "Golden savory patties served with fresh greens & lemon"],
        catIndex: 0,
        price: 175,
        image: "/demos/items/kitchen-pigeon.jpg",
      },
      {
        ar: ["باذنجان مشوي بالرمان والطحينة", "شرائح باذنجان مشوية مع صوص طحينة وحبوب الرمان"],
        en: ["Roasted Eggplant & Pomegranate", "Herb-roasted eggplant finished with creamy tahini & pomegranate"],
        catIndex: 0,
        price: 135,
        image: "/demos/items/kitchen-molokhia.jpg",
      },
    ],
  },
  "demo-market": {
    nameAr: "ماركت الواحة",
    nameEn: "Al-Waha Market",
    bannerAr: "توصيل سريع للطلبات اليومية خلال 30 دقيقة وعروض الأسبوع",
    bannerEn: "30-minute express neighborhood delivery & weekly deals",
    categoriesAr: ["خضار وفواكه طازجة", "ألبان وأجبان", "مقاضي البيت"],
    categoriesEn: ["Fresh Produce", "Dairy & Cheese", "Pantry Essentials"],
    items: [
      {
        ar: ["سلة خضار وفاكهة طازجة", "تشكيلة يومية منتقاة بعناية من المزرعة"],
        en: ["Fresh Daily Produce Basket", "Farm-picked seasonal vegetables & fresh fruits"],
        catIndex: 0,
        price: 145,
        prices: {
          ar: { "سلة 3 كيلو": 145, "سلة 6 كيلو": 270 },
          en: { "3kg Basket": 145, "6kg Basket": 270 },
        },
        image: "/demos/market.jpg",
      },
      {
        ar: ["بوكس عطارة وبهارات فاخرة", "تشكيلة توابل وأعشاب طبيعية في برطمانات محكمة الغلق"],
        en: ["Gourmet Spices & Herbs Box", "Curated aromatic whole spices & herbs in sealed glass jars"],
        catIndex: 2,
        price: 165,
        oldPrice: 200,
        image: "/demos/items/market-breakfast.jpg",
      },
      {
        ar: ["تفاح أحمر مستورد (كيلو)", "مقرمش وحلو المذاق"],
        en: ["Crisp Red Apples (1kg)", "Selected sweet imported apples"],
        catIndex: 0,
        price: 75,
        image: "/demos/items/market-apples.jpg",
      },
      {
        ar: ["زيت زيتون بكر ممتاز 500 مل", "عصرة أولى على البارد"],
        en: ["Extra Virgin Olive Oil 500ml", "First cold-pressed bottle"],
        catIndex: 2,
        price: 260,
        image: "/demos/items/market-oliveoil.jpg",
      },
      {
        ar: ["جبنة فيتا طبيعية 500 جم", "جبنة بيضاء كريمية من حليب طبيعي 100%"],
        en: ["Natural Feta Cheese 500g", "Creamy white cheese crafted from fresh farm milk"],
        catIndex: 1,
        price: 95,
        image: "/demos/items/market-breakfast.jpg",
      },
      {
        ar: ["باكدج ألبان وزبادي بلدي", "حليب طازج كامل الدسم مع 4 عبوات زبادي بلدي"],
        en: ["Fresh Milk & Baladi Yogurt Pack", "Whole farm milk paired with 4 fresh yogurt cups"],
        catIndex: 1,
        price: 85,
        image: "/demos/market.jpg",
      },
    ],
  },
  "demo-store": {
    nameAr: "بوتيك مِسك للهدايا",
    nameEn: "Misk Gifts Boutique",
    bannerAr: "اطلب الآن أونلاين مع تغليف هدايا مجاني ودفع عند الاستلام أو InstaPay",
    bannerEn: "Order online with free gift wrapping & InstaPay or COD",
    categoriesAr: ["عطور فاخرة", "بوكسات هدايا", "معطرات وشموع"],
    categoriesEn: ["Luxury Perfumes", "Gift Boxes", "Candles & Mists"],
    items: [
      {
        ar: ["عطر عنبر وعود مسائي", "ثبات يدوم 24 ساعة بتركيبة شرقية دافئة"],
        en: ["Amber Oud Eau de Parfum", "Long-lasting warm oriental fragrance"],
        catIndex: 0,
        price: 650,
        prices: {
          ar: { "50 مل": 650, "100 مل": 980 },
          en: { "50ml": 650, "100ml": 980 },
        },
        image: "/demos/items/store-perfume.jpg",
      },
      {
        ar: ["بوكس هدية التميز الفاخر", "عطر 50 مل + شمعة معطرة + كارت إهداء خاص"],
        en: ["Signature Gift Set", "50ml perfume + scented soy candle + gift card"],
        catIndex: 1,
        price: 790,
        oldPrice: 950,
        image: "/demos/store.jpg",
      },
      {
        ar: ["شمعة صويا معطرة بالفانيليا والعود", "شمع طبيعي يدوم 40 ساعة بعبير الفانيليا الدافئة"],
        en: ["Vanilla Oud Scented Soy Candle", "Natural soy candle with 40-hour warm vanilla oud burn"],
        catIndex: 2,
        price: 220,
        image: "/demos/items/store-candle.jpg",
      },
      {
        ar: ["عطر زهور الربيع المنعش", "نفحات ياسمين وبرجموت ناعمة"],
        en: ["Spring Blossom EDP", "Soft jasmine and bergamot notes"],
        catIndex: 0,
        price: 580,
        image: "/demos/items/store-floral.jpg",
      },
      {
        ar: ["معطر جو ومفروشات بالمسك", "تركيبة ثابتة للمنزل والمفروشات برائحة المسك الأبيض"],
        en: ["Musk Home & Linen Mist", "Long-lasting crisp white musk room and fabric spray"],
        catIndex: 2,
        price: 195,
        image: "/demos/items/store-floral.jpg",
      },
    ],
  },
  "demo-salon": {
    nameAr: "دار فيروز للعناية",
    nameEn: "Fayrouz Beauty House",
    bannerAr: "احجزي جلسات العناية بأسعار واضحة أو اختاري وضع العرض فقط",
    bannerEn: "Explore transparent service prices and book directly via WhatsApp",
    categoriesAr: ["العناية بالشعر", "البشرة والسبا", "باقات العروض"],
    categoriesEn: ["Hair Care", "Facial & Spa", "Service Packages"],
    items: [
      {
        ar: ["باقة العناية المتكاملة", "تنظيف بشرة عميق + حمام كريم + سيشوار"],
        en: ["Complete Glow Package", "Deep facial cleansing + hair mask + blow dry"],
        catIndex: 2,
        price: 750,
        oldPrice: 920,
        image: "/demos/salon.jpg",
      },
      {
        ar: ["قص وتصفيف احترافي", "يشمل غسيل الشعر وتصفيف حسب الطول"],
        en: ["Precision Cut & Style", "Includes wash and tailored styling"],
        catIndex: 0,
        price: 320,
        prices: {
          ar: { "شعر قصير": 320, "شعر طويل": 420 },
          en: { "Short Hair": 320, "Long Hair": 420 },
        },
        image: "/demos/items/salon-hair.jpg",
      },
      {
        ar: ["جلسة هيدرافيشيال لتنقية البشرة", "ترطيب فوري وتجديد خلايا البشرة"],
        en: ["HydraFacial Renewal Session", "Deep hydration & instant skin glow"],
        catIndex: 1,
        price: 550,
        image: "/demos/items/salon-facial.jpg",
      },
      {
        ar: ["جلسة استرخاء وسبا متكاملة", "عناية شاملة في أجواء هادئة مع مشروب ضيافة فاخر"],
        en: ["Full Spa Relaxation Session", "Complete soothing care in our calm luxury lounge"],
        catIndex: 1,
        price: 480,
        image: "/demos/items/salon-nails.jpg",
      },
    ],
  },
  "demo-services": {
    nameAr: "إنجاز للخدمات المنزلية",
    nameEn: "Enjaz Home Care",
    bannerAr: "أسعار ثابتة وشفافة قبل وصول الفني مع ضمان 30 يوماً على الخدمة",
    bannerEn: "Transparent upfront pricing & 30-day service warranty",
    categoriesAr: ["صيانة التكييف", "السباكة والكهرباء", "النظافة العميقة"],
    categoriesEn: ["AC Maintenance", "Plumbing & Electrical", "Deep Cleaning"],
    items: [
      {
        ar: ["غسيل وصيانة تكييف سبليت", "تنظيف الفلاتر والوحدة الداخلية والخارجية وفحص الفريون"],
        en: ["Split AC Full Service", "Indoor & outdoor deep wash plus freon pressure check"],
        catIndex: 0,
        price: 350,
        oldPrice: 450,
        image: "/demos/services.jpg",
      },
      {
        ar: ["تنظيف شامل للشقة", "تنظيف وتطهير الغرف والمطبخ والحمامات بفريق متخصص"],
        en: ["Full Apartment Cleaning", "Complete deep cleaning by trained specialists"],
        catIndex: 2,
        price: 850,
        prices: {
          ar: { "شقة غرفتين": 850, "شقة 3 غرف": 1150, "فيلا": 1800 },
          en: { "2-Bedroom": 850, "3-Bedroom": 1150, Villa: 1800 },
        },
        image: "/demos/items/services-cleaning.jpg",
      },
      {
        ar: ["صيانة شاملة وكشف أعطال منزلية", "زيارة فني مجهز بالكامل لفحص وإصلاح الأعطال بسرعة"],
        en: ["Full Home Repair & Diagnostics", "Certified technician visit equipped for rapid home fixes"],
        catIndex: 1,
        price: 250,
        image: "/demos/items/services-electric.jpg",
      },
      {
        ar: ["فحص وشحن فريون التكييف", "ضبط كفاءة التبريد والتأكد من عدم وجود أي تسريب"],
        en: ["AC Inspection & Freon Refill", "Cooling optimization & full pressure leak diagnostics"],
        catIndex: 0,
        price: 280,
        image: "/demos/items/services-plumbing.jpg",
      },
    ],
  },
};

export const isBuiltinDemoSlug = (slug: string): boolean =>
  Boolean(slug && DEMO_TEMPLATES[slug]);

export const buildDemoRestaurant = (
  slug: string,
  locale: string
): DemoRestaurantProfile | null => {
  const card = DEMO_SHOWCASES.find((d) => d.slug === slug);
  const template = DEMO_TEMPLATES[slug];
  if (!card || !template) return null;

  const isEn = locale === "en";
  const categories = isEn ? template.categoriesEn : template.categoriesAr;

  const menu_items: DemoMenuItem[] = template.items.map((seed, idx) => {
    const [name, description] = isEn ? seed.en : seed.ar;
    return {
      id: `${slug}-item-${idx + 1}`,
      name,
      description,
      category: categories[seed.catIndex] ?? categories[0] ?? "",
      price: seed.price,
      ...(seed.oldPrice ? { old_price: seed.oldPrice } : {}),
      ...(seed.prices ? { prices: isEn ? seed.prices.en : seed.prices.ar } : {}),
      image: seed.image,
      available: true,
    };
  });

  return {
    id: slug,
    user_id: slug,
    slug,
    business_type: slug === "demo-salon" || slug === "demo-services" ? "services" : "products",
    business_name: isEn ? template.nameEn : template.nameAr,
    primary_color: card.accentColor,
    logo: card.coverImage,
    is_active: true,
    is_builtin_demo: true,
    bio_hub_enabled: false,
    whatsapp_ordering_enabled: true,
    cashier_ordering_enabled: true,
    show_table_number: slug === "demo-restaurant" || slug === "demo-cafe",
    show_queue_number: false,
    show_phone_number: true,
    whatsapp_number: "201000000000",
    payment_methods_allowed: "all",
    vodafone_cash_number: "01000000000",
    instapay_account: "demo@instapay",
    announcement_enabled: true,
    announcement_text: isEn ? template.bannerEn : template.bannerAr,
    categories,
    delivery_areas: [
      { name: isEn ? "City Center" : "وسط البلد", price: 25 },
      { name: isEn ? "Suburbs" : "المناطق المجاورة", price: 45 },
    ],
    plan_id: "pro",
    plans: {
      id: "pro",
      allow_whatsapp_orders: true,
      allow_bio_hub: false,
    },
    menu_items,
  };
};
