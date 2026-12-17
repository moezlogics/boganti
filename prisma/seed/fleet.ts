/**
 * Fleet, transfer classes and reviews as published on boganti.com.
 * Arabic goes in `ar` and is stored in each row's translations column.
 */
const M = (name: string) => `/media/${name}.jpg`;

export type SeedCategory = {
  slug: string;
  name: string;
  homeDescription: string;
  cardDescription: string;
  image: string;
  brands: string[];
  vehicleCount: string;
  fromPrice: number;
  featured?: boolean;
  heroVehicleSlug?: string;
  listed?: boolean;
  ar: { name: string; homeDescription: string; cardDescription: string };
};

export const CATEGORIES: SeedCategory[] = [
  {
    slug: "luxury-cars",
    name: "Luxury Cars",
    homeDescription: "Experience the thrill of driving a Lamborghini Huracán Spyder. Ultimate performance meets open-top luxury.",
    cardDescription: "Premium sedans and convertibles from the world's finest brands",
    image: M("lambo-front"),
    brands: ["Lamborghini", "Ferrari", "McLaren", "Porsche"],
    vehicleCount: "45",
    fromPrice: 300,
    featured: true,
    heroVehicleSlug: "lamborghini-huracan-evo-spyder",
    ar: {
      name: "سيارات فاخرة",
      homeDescription: "عِش متعة قيادة لامبورغيني هوراكان سبايدر. أداء استثنائي وفخامة السقف المكشوف.",
      cardDescription: "سيارات سيدان ومكشوفة فاخرة من أرقى العلامات العالمية",
    },
  },
  {
    slug: "supercars",
    name: "Supercars",
    homeDescription: "Experience ultimate performance and prestige with the world's most exclusive vehicles.",
    cardDescription: "Ultimate performance machines for the thrill-seeker",
    image: M("dubai-luxury-car"),
    brands: ["Ferrari", "Lamborghini", "McLaren", "Porsche"],
    vehicleCount: "25",
    fromPrice: 800,
    ar: {
      name: "سيارات خارقة",
      homeDescription: "استمتع بأقصى درجات الأداء والفخامة مع أكثر السيارات تميزاً في العالم.",
      cardDescription: "آلات أداء فائق لعشاق الإثارة",
    },
  },
  {
    slug: "family-cars",
    name: "Family Cars",
    homeDescription: "Spacious and comfortable luxury SUVs perfect for family trips and group travel.",
    cardDescription: "Spacious luxury SUVs for comfort and style",
    image: M("dubai-luxury-car"),
    brands: ["Range Rover", "Cadillac", "Mercedes", "BMW"],
    vehicleCount: "30",
    fromPrice: 200,
    ar: {
      name: "سيارات عائلية",
      homeDescription: "سيارات دفع رباعي فاخرة وواسعة ومريحة، مثالية للرحلات العائلية والسفر الجماعي.",
      cardDescription: "سيارات دفع رباعي فاخرة وواسعة للراحة والأناقة",
    },
  },
  {
    slug: "large-vehicles",
    name: "Large Vehicles",
    homeDescription: "Premium SUVs and luxury vans for groups, events, and corporate transfers.",
    cardDescription: "Premium vans and SUVs for groups and events",
    image: M("dubai-luxury-car"),
    brands: ["GMC", "Lincoln", "Mercedes", "Escalade"],
    vehicleCount: "20",
    fromPrice: 350,
    ar: {
      name: "مركبات كبيرة",
      homeDescription: "سيارات دفع رباعي فاخرة وحافلات صغيرة راقية للمجموعات والمناسبات وتنقلات الشركات.",
      cardDescription: "حافلات صغيرة وسيارات دفع رباعي فاخرة للمجموعات والمناسبات",
    },
  },
  {
    slug: "off-road",
    name: "Off-Road Buggies",
    homeDescription: "High-performance Can-Am buggies for the Dubai desert.",
    cardDescription: "Can-Am buggies for dune adventures",
    image: M("buggy-1"),
    brands: ["Can-Am"],
    vehicleCount: "6",
    fromPrice: 750,
    listed: false,
    ar: {
      name: "باجي الطرق الوعرة",
      homeDescription: "باجي كان-آم عالية الأداء لصحراء دبي.",
      cardDescription: "باجي كان-آم لمغامرات الكثبان",
    },
  },
];

type VAr = Partial<Record<"tagline" | "typeLabel" | "badge" | "description" | "transmission" | "fuelType", string>> & {
  features?: string[];
  highlights?: string[];
};

export type SeedVehicle = {
  slug: string;
  name: string;
  brand: string;
  categories: string[];
  tagline?: string;
  typeLabel?: string;
  badge?: string;
  description: string;
  images: string[];
  video?: string;
  seats?: number;
  bags?: number;
  horsepower?: number;
  acceleration?: string;
  topSpeed?: string;
  engine?: string;
  transmission?: string;
  fuelType?: string;
  year?: number;
  pricePerHour?: number;
  pricePerDay?: number;
  price30Min?: number;
  price60Min?: number;
  highlights?: string[];
  features: string[];
  showOnHome?: boolean;
  featured?: boolean;
  ar: VAr;
};

export const VEHICLES: SeedVehicle[] = [
  // ---------------------------------------------------------------- Luxury
  {
    slug: "lamborghini-huracan-evo-spyder",
    name: "Lamborghini Huracán EVO Spyder",
    brand: "Lamborghini",
    categories: ["luxury-cars"],
    typeLabel: "Supercar",
    tagline: "Yellow Beast",
    description:
      "The Huracán EVO Spyder pairs a naturally aspirated 5.2-litre V10 with an open roof, so every run along Jumeirah Beach Road comes with the full sound of 640 horsepower. Rear-wheel steering and torque vectoring keep it composed in the city, and launch control turns any open stretch into a 2.9-second sprint to 100 km/h.",
    images: [M("lambo-side"), M("lambo-blue-dubai"), M("lambo-blue-palms"), M("lambo-interior-blue")],
    seats: 2,
    horsepower: 640,
    engine: "5.2L V10",
    topSpeed: "325 km/h",
    acceleration: "2.9s",
    pricePerDay: 3500,
    pricePerHour: 800,
    features: ["Convertible Top", "Carbon Fiber", "Launch Control", "Sport Exhaust"],
    featured: true,
    ar: {
      typeLabel: "سيارة خارقة",
      tagline: "الوحش الأصفر",
      description:
        "تجمع هوراكان إيفو سبايدر بين محرك V10 سعة 5.2 لتر بسحب طبيعي وسقف مكشوف، لتستمتع بصوت 640 حصاناً كاملاً على طريق شاطئ جميرا. التوجيه الخلفي وتوزيع العزم يمنحانها ثباتاً داخل المدينة، ونظام الانطلاق يوصلك إلى 100 كم/س في 2.9 ثانية.",
      features: ["سقف قابل للطي", "ألياف الكربون", "نظام الانطلاق", "عادم رياضي"],
    },
  },
  {
    slug: "lamborghini-huracan-spyder-blue",
    name: "Lamborghini Huracán Spyder",
    brand: "Lamborghini",
    categories: ["luxury-cars", "supercars"],
    typeLabel: "Supercar",
    badge: "Most Popular",
    tagline: "Spyder Blue",
    description:
      "Our blue Huracán Spyder is the car most guests ask for by name: a 640 HP V10 convertible finished in a deep metallic blue that photographs beautifully against the Dubai Marina skyline and the Palm. Drop the roof in under 20 seconds and enjoy the sharpest open-top supercar in the fleet.",
    images: [M("lambo-blue-dubai"), M("lambo-blue-palms"), M("lambo-interior-blue"), M("lambo-front"), M("lambo-side")],
    seats: 2,
    horsepower: 640,
    engine: "5.2L V10",
    topSpeed: "325 km/h",
    acceleration: "2.9s",
    pricePerDay: 3500,
    pricePerHour: 800,
    features: ["Convertible Top", "Carbon Fiber", "Launch Control", "Sport Exhaust"],
    ar: {
      typeLabel: "سيارة خارقة",
      badge: "الأكثر طلباً",
      tagline: "سبايدر الزرقاء",
      description:
        "هوراكان سبايدر الزرقاء هي السيارة التي يطلبها ضيوفنا بالاسم: سيارة مكشوفة بمحرك V10 بقوة 640 حصاناً ولون أزرق معدني عميق يبدو رائعاً أمام أفق دبي مارينا ونخلة جميرا. افتح السقف في أقل من 20 ثانية واستمتع بأكثر سيارة خارقة مكشوفة حدّةً في أسطولنا.",
      features: ["سقف قابل للطي", "ألياف الكربون", "نظام الانطلاق", "عادم رياضي"],
    },
  },
  {
    slug: "mercedes-g63",
    name: "Mercedes-AMG G63",
    brand: "Mercedes-AMG",
    categories: ["luxury-cars", "family-cars"],
    typeLabel: "Executive SUV",
    tagline: "The Ultimate Statement",
    description:
      "The G63 is Dubai's favourite status SUV: a hand-built 4.0-litre V8 biturbo with 585 horsepower inside the iconic boxy body. Five full-size seats, a Designo interior and Burmester sound make it as comfortable for a family day out as it is for an arrival at a Downtown hotel.",
    images: [M("g-wagon-blue-side"), M("g-wagon-blue-rear"), M("g-wagon-rear-dubai")],
    seats: 5,
    bags: 4,
    horsepower: 585,
    engine: "4.0L V8 Biturbo",
    topSpeed: "220 km/h",
    acceleration: "4.5s",
    pricePerDay: 2800,
    pricePerHour: 600,
    features: ["585 HP V8 Biturbo", "AMG Performance", "Designo Interior", "360° Camera", "Night Vision", "Burmester Sound"],
    ar: {
      typeLabel: "سيارة دفع رباعي تنفيذية",
      tagline: "البصمة المطلقة",
      description:
        "جي 63 هي سيارة الدفع الرباعي المفضلة في دبي: محرك V8 مزدوج التيربو سعة 4.0 لتر مُجمّع يدوياً بقوة 585 حصاناً داخل الهيكل الأيقوني. خمسة مقاعد واسعة ومقصورة ديزاينو ونظام صوت بورميستر تجعلها مريحة ليوم عائلي كما هي مثالية للوصول إلى فنادق وسط المدينة.",
      features: ["محرك V8 مزدوج التيربو 585 حصاناً", "أداء AMG", "مقصورة ديزاينو", "كاميرا 360°", "رؤية ليلية", "نظام صوت بورميستر"],
    },
  },
  {
    slug: "bmw-m4-competition-convertible",
    name: "BMW M4 Competition Convertible",
    brand: "BMW M",
    categories: ["luxury-cars"],
    typeLabel: "Sports Car",
    description:
      "A four-seat convertible with a 503 HP twin-turbo straight-six and M xDrive all-wheel drive. The M4 Competition is the easiest way to enjoy open-air driving in Dubai with room for two more passengers, and it is just as happy on the desert road to Hatta as on Sheikh Zayed Road.",
    images: [M("bmw-convertible-front"), M("bmw-convertible-side")],
    seats: 4,
    horsepower: 503,
    engine: "3.0L Twin-Turbo I6",
    topSpeed: "290 km/h",
    acceleration: "3.7s",
    pricePerDay: 1800,
    pricePerHour: 400,
    features: ["M xDrive", "Carbon Roof", "Harman Kardon", "M Track Mode"],
    ar: {
      typeLabel: "سيارة رياضية",
      description:
        "سيارة مكشوفة بأربعة مقاعد ومحرك سداسي مستقيم مزدوج التيربو بقوة 503 أحصنة ونظام دفع رباعي M xDrive. إم 4 كومبتيشن هي أسهل طريقة للاستمتاع بالقيادة المكشوفة في دبي مع مكان لراكبين إضافيين، وتتألق على طريق حتا الصحراوي كما على شارع الشيخ زايد.",
      features: ["دفع رباعي M xDrive", "سقف كربوني", "نظام صوت هارمان كاردون", "وضع M للحلبة"],
    },
  },
  {
    slug: "land-rover-defender-mansory",
    name: "Land Rover Defender Mansory",
    brand: "Mansory",
    categories: ["luxury-cars", "family-cars"],
    typeLabel: "Bespoke Edition",
    tagline: "Custom Luxury Off-Road",
    description:
      "A Defender rebuilt by Mansory with a widebody kit and a hand-trimmed orange leather interior. Under the bonnet is a 525 HP supercharged V8, and Terrain Response means it is as capable on the sand as it is striking on the Boulevard. Seven seats make it a rare bespoke car that the whole family can enjoy.",
    images: [M("defender-interior-orange"), M("defender-interior-seats")],
    seats: 7,
    bags: 6,
    horsepower: 525,
    engine: "5.0L Supercharged V8",
    topSpeed: "240 km/h",
    acceleration: "5.2s",
    pricePerDay: 2200,
    pricePerHour: 450,
    features: ["Mansory Bodykit", "Custom Orange Interior", "525 HP V8", "Terrain Response", "Meridian Sound", "Panoramic Roof"],
    ar: {
      typeLabel: "إصدار خاص",
      tagline: "فخامة مخصصة للطرق الوعرة",
      description:
        "ديفندر أعادت مانسوري بناءها بهيكل عريض ومقصورة جلدية برتقالية مخيطة يدوياً. تحت الغطاء محرك V8 بشاحن فائق بقوة 525 حصاناً، ونظام Terrain Response يجعلها قادرة على الرمال بقدر ما هي لافتة في البوليفارد. سبعة مقاعد تجعلها سيارة مخصصة نادرة تستمتع بها العائلة كلها.",
      features: ["طقم هيكل مانسوري", "مقصورة برتقالية مخصصة", "محرك V8 بقوة 525 حصاناً", "نظام Terrain Response", "نظام صوت ميريديان", "سقف بانورامي"],
    },
  },
  {
    slug: "ferrari-488-spider",
    name: "Ferrari 488 Spider",
    brand: "Ferrari",
    categories: ["luxury-cars"],
    typeLabel: "Supercar",
    description:
      "Ferrari's mid-engined V8 convertible: 670 horsepower from a 3.9-litre twin-turbo engine, a retractable hardtop that folds in 14 seconds and carbon-ceramic brakes. The Manettino dial lets you move from a relaxed cruise to full race mode with a flick of the thumb.",
    images: [M("lambo-side"), M("lambo-rear-side")],
    seats: 2,
    horsepower: 670,
    engine: "3.9L V8 Twin-Turbo",
    topSpeed: "330 km/h",
    acceleration: "3.0s",
    pricePerDay: 3200,
    pricePerHour: 750,
    features: ["Retractable Hardtop", "Racing Seats", "Ceramic Brakes", "Manettino Dial"],
    ar: {
      typeLabel: "سيارة خارقة",
      description:
        "سيارة فيراري المكشوفة بمحرك V8 وسطي: 670 حصاناً من محرك مزدوج التيربو سعة 3.9 لتر، وسقف صلب قابل للطي في 14 ثانية، ومكابح كربونية سيراميكية. يتيح لك مفتاح المانيتينو الانتقال من القيادة الهادئة إلى وضع السباق بلمسة إبهام.",
      features: ["سقف صلب قابل للطي", "مقاعد سباق", "مكابح سيراميكية", "مفتاح مانيتينو"],
    },
  },
  {
    slug: "rolls-royce-ghost",
    name: "Rolls-Royce Ghost",
    brand: "Rolls-Royce",
    categories: ["luxury-cars"],
    typeLabel: "Ultra Luxury",
    description:
      "The Ghost is the quietest way to travel in Dubai. A 6.75-litre twin-turbo V12 moves it with no effort at all, the Starlight headliner glows above the rear seats, and massage seats and a champagne cooler turn any transfer into an occasion. Ideal for weddings, business arrivals and special evenings.",
    images: [M("lambo-interior"), M("lambo-back")],
    seats: 4,
    horsepower: 563,
    engine: "6.75L V12 Twin-Turbo",
    topSpeed: "250 km/h",
    acceleration: "4.8s",
    pricePerDay: 4000,
    pricePerHour: 900,
    features: ["Starlight Headliner", "Massage Seats", "Champagne Cooler", "Bespoke Audio"],
    ar: {
      typeLabel: "فخامة مطلقة",
      description:
        "غوست هي أهدأ وسيلة للتنقل في دبي. محرك V12 مزدوج التيربو سعة 6.75 لتر يحركها دون أي جهد، وسقف النجوم يضيء فوق المقاعد الخلفية، ومقاعد التدليك وثلاجة الشمبانيا تجعل كل مشوار مناسبة خاصة. مثالية لحفلات الزفاف ورحلات العمل والأمسيات المميزة.",
      features: ["سقف النجوم", "مقاعد تدليك", "ثلاجة شمبانيا", "نظام صوت مخصص"],
    },
  },
  // ---------------------------------------------------------------- Supercars
  {
    slug: "lamborghini-aventador",
    name: "Lamborghini Aventador",
    brand: "Lamborghini",
    categories: ["supercars"],
    typeLabel: "Supercar",
    badge: "Flagship",
    description:
      "Lamborghini's flagship V12. 770 horsepower, scissor doors and a top speed of 350 km/h make the Aventador the most dramatic car you can drive in Dubai. Every arrival is an event.",
    images: [M("lambo-side")],
    seats: 2,
    horsepower: 770,
    engine: "6.5L V12",
    topSpeed: "350 km/h",
    acceleration: "2.8s",
    pricePerDay: 5000,
    features: ["Naturally Aspirated V12", "Scissor Doors", "Carbon Monocoque", "Launch Control"],
    ar: {
      typeLabel: "سيارة خارقة",
      badge: "الطراز الرائد",
      description:
        "طراز لامبورغيني الرائد بمحرك V12. قوة 770 حصاناً وأبواب مقصية وسرعة قصوى 350 كم/س تجعل أفينتادور أكثر سيارة إثارة يمكنك قيادتها في دبي. كل وصول يصبح حدثاً.",
      features: ["محرك V12 بسحب طبيعي", "أبواب مقصية", "هيكل كربوني أحادي", "نظام الانطلاق"],
    },
  },
  {
    slug: "lamborghini-urus",
    name: "Lamborghini Urus",
    brand: "Lamborghini",
    categories: ["supercars"],
    typeLabel: "Super SUV",
    badge: "Super SUV",
    description:
      "The Urus brings supercar pace to an SUV with five seats and a usable boot. A 650 HP twin-turbo V8 reaches 100 km/h in 3.6 seconds, so you can bring friends or luggage without giving up the Lamborghini experience.",
    images: [M("lambo-front")],
    seats: 5,
    horsepower: 650,
    engine: "4.0L V8 Twin-Turbo",
    topSpeed: "305 km/h",
    acceleration: "3.6s",
    pricePerDay: 2800,
    features: ["650 HP Twin-Turbo V8", "All-Wheel Drive", "Five Seats", "Tamburo Drive Modes"],
    ar: {
      typeLabel: "سيارة دفع رباعي خارقة",
      badge: "دفع رباعي خارق",
      description:
        "تقدم أوروس أداء السيارات الخارقة في سيارة دفع رباعي بخمسة مقاعد وصندوق واسع. محرك V8 مزدوج التيربو بقوة 650 حصاناً يصل إلى 100 كم/س في 3.6 ثانية، لتصطحب أصدقاءك أو أمتعتك دون التخلي عن تجربة لامبورغيني.",
      features: ["محرك V8 مزدوج التيربو 650 حصاناً", "دفع رباعي", "خمسة مقاعد", "أوضاع قيادة تامبورو"],
    },
  },
  {
    slug: "ferrari-488-gtb",
    name: "Ferrari 488 GTB",
    brand: "Ferrari",
    categories: ["supercars"],
    typeLabel: "Supercar",
    badge: "Italian Legend",
    description:
      "The coupé version of Ferrari's twin-turbo V8 legend. 670 horsepower, razor-sharp steering and a chassis tuned on the Fiorano track make the 488 GTB one of the most rewarding drivers' cars ever built.",
    images: [M("lambo-side")],
    seats: 2,
    horsepower: 670,
    engine: "3.9L V8 Twin-Turbo",
    topSpeed: "330 km/h",
    acceleration: "3.0s",
    pricePerDay: 3800,
    features: ["670 HP Twin-Turbo V8", "Side Slip Control", "Carbon-Ceramic Brakes", "Manettino Dial"],
    ar: {
      typeLabel: "سيارة خارقة",
      badge: "أسطورة إيطالية",
      description:
        "النسخة الكوبيه من أسطورة فيراري بمحرك V8 مزدوج التيربو. قوة 670 حصاناً وتوجيه دقيق وهيكل مضبوط على حلبة فيورانو تجعل 488 جي تي بي من أمتع سيارات القيادة على الإطلاق.",
      features: ["محرك V8 مزدوج التيربو 670 حصاناً", "نظام التحكم بالانزلاق", "مكابح كربونية سيراميكية", "مفتاح مانيتينو"],
    },
  },
  {
    slug: "mclaren-720s",
    name: "McLaren 720S",
    brand: "McLaren",
    categories: ["supercars"],
    typeLabel: "Supercar",
    badge: "Track Beast",
    description:
      "Built around a carbon-fibre Monocage, the 720S weighs little and makes 720 horsepower, which is why it feels faster than almost anything else on the road. Dihedral doors and a glass canopy give it a presence no other supercar matches.",
    images: [M("lambo-rear-side")],
    seats: 2,
    horsepower: 720,
    engine: "4.0L V8 Twin-Turbo",
    topSpeed: "341 km/h",
    acceleration: "2.9s",
    pricePerDay: 4200,
    features: ["Carbon Fibre Monocage", "Dihedral Doors", "Proactive Chassis Control", "Track Mode"],
    ar: {
      typeLabel: "سيارة خارقة",
      badge: "وحش الحلبات",
      description:
        "صُممت 720 إس حول هيكل مونوكيج من ألياف الكربون، فهي خفيفة الوزن وتنتج 720 حصاناً، ولهذا تبدو أسرع من أي سيارة أخرى تقريباً على الطريق. أبوابها الجناحية ومظلتها الزجاجية تمنحانها حضوراً لا تضاهيه أي سيارة خارقة أخرى.",
      features: ["هيكل مونوكيج من ألياف الكربون", "أبواب جناحية", "نظام التحكم الاستباقي بالهيكل", "وضع الحلبة"],
    },
  },
  {
    slug: "porsche-911-turbo-s",
    name: "Porsche 911 Turbo S",
    brand: "Porsche",
    categories: ["supercars"],
    typeLabel: "Supercar",
    badge: "German Engineering",
    description:
      "The quickest-accelerating car in our supercar collection: 650 horsepower and all-wheel drive take the 911 Turbo S to 100 km/h in 2.7 seconds. Comfortable enough for daily driving, with room for small bags in the front.",
    images: [M("lambo-back")],
    seats: 4,
    horsepower: 650,
    engine: "3.8L Twin-Turbo Flat-6",
    topSpeed: "330 km/h",
    acceleration: "2.7s",
    pricePerDay: 2500,
    features: ["All-Wheel Drive", "Sport Chrono Package", "PDK Gearbox", "Adaptive Aerodynamics"],
    ar: {
      typeLabel: "سيارة خارقة",
      badge: "هندسة ألمانية",
      description:
        "أسرع سيارة تسارعاً في مجموعتنا من السيارات الخارقة: 650 حصاناً ودفع رباعي يوصلان 911 توربو إس إلى 100 كم/س في 2.7 ثانية. مريحة بما يكفي للقيادة اليومية، مع مساحة للحقائب الصغيرة في الأمام.",
      features: ["دفع رباعي", "باقة سبورت كرونو", "ناقل حركة PDK", "ديناميكا هوائية متكيفة"],
    },
  },
  // ---------------------------------------------------------------- Family
  {
    slug: "range-rover-autobiography-lwb",
    name: "Range Rover Autobiography LWB",
    brand: "Range Rover",
    categories: ["family-cars"],
    typeLabel: "British Luxury",
    tagline: "Executive Class Travel",
    description:
      "The long-wheelbase Range Rover Autobiography gives rear passengers the space of a limousine, with executive seats, hot-stone massage and Meridian 3D sound. It is the calmest way to move a family or business guests around Dubai and Abu Dhabi.",
    images: [M("dubai-luxury-car")],
    seats: 5,
    bags: 5,
    pricePerDay: 2200,
    pricePerHour: 450,
    features: ["Executive Rear Seats", "Hot Stone Massage", "Meridian 3D", "Pixel LED", "HEPA Filter", "Gesture Control"],
    ar: {
      typeLabel: "فخامة بريطانية",
      tagline: "سفر بدرجة رجال الأعمال",
      description:
        "تمنح رنج روفر أوتوبيوغرافي ذات قاعدة العجلات الطويلة ركاب المقاعد الخلفية مساحة سيارة الليموزين، مع مقاعد تنفيذية وتدليك بالحجر الساخن ونظام صوت ميريديان ثلاثي الأبعاد. إنها أهدأ طريقة لتنقل العائلة أو ضيوف العمل في دبي وأبوظبي.",
      features: ["مقاعد خلفية تنفيذية", "تدليك بالحجر الساخن", "صوت ميريديان ثلاثي الأبعاد", "مصابيح Pixel LED", "فلتر HEPA", "التحكم بالإيماءات"],
    },
  },
  {
    slug: "rolls-royce-cullinan",
    name: "Rolls-Royce Cullinan",
    brand: "Rolls-Royce",
    categories: ["family-cars"],
    typeLabel: "Ultra Luxury SUV",
    tagline: "The Pinnacle of Luxury",
    description:
      "Rolls-Royce's SUV combines the Starlight headliner, a 6.75-litre V12 and rear-hinged coach doors with the height and space of a large SUV. The Viewing Suite seats fold out of the boot for sunset stops in the desert.",
    images: [M("dubai-luxury-car")],
    seats: 5,
    bags: 4,
    engine: "6.75L V12",
    pricePerDay: 5000,
    pricePerHour: 1000,
    features: ["Starlight Headliner", "Viewing Suite", "6.75L V12", "Bespoke Audio", "Champagne Cooler", "Suicide Doors"],
    ar: {
      typeLabel: "سيارة دفع رباعي فائقة الفخامة",
      tagline: "قمة الفخامة",
      description:
        "تجمع سيارة رولز رويس الرياضية متعددة الاستخدامات بين سقف النجوم ومحرك V12 سعة 6.75 لتر والأبواب الخلفية العكسية، مع ارتفاع ومساحة سيارة دفع رباعي كبيرة. تنبسط مقاعد Viewing Suite من الصندوق لوقفات الغروب في الصحراء.",
      features: ["سقف النجوم", "مقاعد Viewing Suite", "محرك V12 سعة 6.75 لتر", "نظام صوت مخصص", "ثلاجة شمبانيا", "أبواب عكسية"],
    },
  },
  {
    slug: "bentley-bentayga",
    name: "Bentley Bentayga",
    brand: "Bentley",
    categories: ["family-cars"],
    typeLabel: "Grand Tourer SUV",
    tagline: "Handcrafted Excellence",
    description:
      "Hand-stitched diamond quilting, Naim audio and rear-seat entertainment make the Bentayga a grand tourer for the whole family. Its W12 engine is smooth and effortless on long drives to Abu Dhabi or Ras Al Khaimah.",
    images: [M("dubai-luxury-car")],
    seats: 5,
    bags: 4,
    engine: "6.0L W12",
    pricePerDay: 3500,
    pricePerHour: 700,
    features: ["W12 Engine", "Naim Audio", "Diamond Quilting", "Air Ionizer", "Rear Entertainment", "Night Vision"],
    ar: {
      typeLabel: "سيارة دفع رباعي للرحلات الطويلة",
      tagline: "تميّز مصنوع يدوياً",
      description:
        "خياطة ماسية يدوية ونظام صوت Naim وشاشات ترفيه خلفية تجعل بنتايغا سيارة رحلات للعائلة كلها. محركها W12 سلس ومريح في الرحلات الطويلة إلى أبوظبي أو رأس الخيمة.",
      features: ["محرك W12", "نظام صوت Naim", "خياطة ماسية", "مؤيّن هواء", "ترفيه خلفي", "رؤية ليلية"],
    },
  },
  {
    slug: "cadillac-escalade-esv",
    name: "Cadillac Escalade ESV",
    brand: "Cadillac",
    categories: ["family-cars"],
    typeLabel: "American Full-Size",
    tagline: "Bold. Spacious. Iconic.",
    description:
      "Eight seats and room for eight bags make the Escalade ESV the most practical luxury car in our family fleet. A 38-inch curved OLED dashboard, 36-speaker AKG sound and rear entertainment keep everyone happy on airport runs and day trips.",
    images: [M("dubai-luxury-car")],
    seats: 8,
    bags: 8,
    pricePerDay: 1600,
    pricePerHour: 320,
    features: ['38" OLED Curved', "Super Cruise", "AKG 36 Speakers", "Rear Entertainment", "Magnetic Ride", "Night Vision"],
    ar: {
      typeLabel: "سيارة أمريكية كبيرة",
      tagline: "جريئة. واسعة. أيقونية.",
      description:
        "ثمانية مقاعد ومساحة لثماني حقائب تجعل إسكاليد ESV أكثر سيارة فاخرة عملية في أسطولنا العائلي. شاشة OLED منحنية بقياس 38 بوصة ونظام صوت AKG بـ36 سماعة وترفيه خلفي تُسعد الجميع في رحلات المطار والرحلات اليومية.",
      features: ["شاشة OLED منحنية 38 بوصة", "نظام Super Cruise", "36 سماعة AKG", "ترفيه خلفي", "تعليق مغناطيسي", "رؤية ليلية"],
    },
  },
  // ---------------------------------------------------------------- Off-road
  {
    slug: "can-am-x-rs-turbo",
    name: "Can-Am X RS Turbo",
    brand: "Can-Am",
    categories: ["off-road"],
    typeLabel: "Off-Road",
    description:
      "Experience the ultimate desert adventure with the Can-Am X RS Turbo. This high-performance off-road vehicle combines raw power with precision handling, making it perfect for conquering Dubai's majestic sand dunes.",
    images: [M("buggy-1"), M("buggy-2"), M("buggy-3")],
    seats: 4,
    horsepower: 200,
    engine: "900cc Turbo",
    transmission: "CVT Automatic",
    topSpeed: "130 km/h",
    acceleration: "0-100 in 5.2s",
    fuelType: "Premium Petrol",
    year: 2024,
    pricePerHour: 1200,
    pricePerDay: 8500,
    features: ["Turbocharged Engine", "4-Wheel Drive", "Sport Suspension", "Roll Cage Protection", "GPS Navigation", "Air Conditioning", "Premium Sound System", "LED Lighting Package"],
    showOnHome: true,
    featured: true,
    ar: {
      typeLabel: "طرق وعرة",
      transmission: "أوتوماتيك CVT",
      fuelType: "بنزين ممتاز",
      description:
        "عِش أقصى مغامرات الصحراء مع كان-آم إكس آر إس توربو. تجمع هذه المركبة عالية الأداء بين القوة الخام والتحكم الدقيق، ما يجعلها مثالية لغزو كثبان دبي الرملية المهيبة.",
      features: ["محرك تيربو", "دفع رباعي", "تعليق رياضي", "قفص حماية", "ملاحة GPS", "تكييف هواء", "نظام صوت ممتاز", "باقة إضاءة LED"],
    },
  },
  {
    slug: "can-am-x-rs-pro",
    name: "Can-Am X RS Pro",
    brand: "Can-Am",
    categories: ["off-road"],
    typeLabel: "Off-Road",
    description:
      "The Can-Am X RS Pro delivers professional-grade performance for serious off-road enthusiasts. Built for endurance and reliability, this vehicle ensures an unforgettable desert experience.",
    images: [M("buggy-2"), M("buggy-1"), M("buggy-4")],
    seats: 4,
    horsepower: 195,
    engine: "900cc Pro Series",
    transmission: "CVT Automatic",
    topSpeed: "125 km/h",
    acceleration: "0-100 in 5.5s",
    fuelType: "Premium Petrol",
    year: 2024,
    pricePerHour: 1100,
    pricePerDay: 7800,
    features: ["High-Performance Engine", "Enhanced Suspension", "4-Wheel Drive", "Safety Roll Cage", "Bluetooth Connectivity", "Climate Control", "Storage Compartments", "Racing Seats"],
    showOnHome: true,
    ar: {
      typeLabel: "طرق وعرة",
      transmission: "أوتوماتيك CVT",
      fuelType: "بنزين ممتاز",
      description:
        "تقدم كان-آم إكس آر إس برو أداءً احترافياً لعشاق الطرق الوعرة الجادين. صُممت للتحمل والاعتمادية لتضمن لك تجربة صحراوية لا تُنسى.",
      features: ["محرك عالي الأداء", "تعليق محسّن", "دفع رباعي", "قفص أمان", "اتصال بلوتوث", "تحكم بالمناخ", "مساحات تخزين", "مقاعد سباق"],
    },
  },
  {
    slug: "can-am-x-rs-elite",
    name: "Can-Am X RS Elite",
    brand: "Can-Am",
    categories: ["off-road"],
    typeLabel: "Off-Road",
    description:
      "The pinnacle of off-road luxury, the Can-Am X RS Elite combines unmatched power with premium comfort. Every detail is crafted for those who demand the best.",
    images: [M("buggy-3"), M("buggy-5"), M("buggy-6")],
    seats: 4,
    horsepower: 200,
    engine: "900cc Elite Turbo",
    transmission: "CVT Sport",
    topSpeed: "135 km/h",
    acceleration: "0-100 in 4.9s",
    fuelType: "Premium Petrol",
    year: 2024,
    pricePerHour: 1250,
    pricePerDay: 9000,
    features: ["Elite Performance Package", "Premium Leather Seats", "Advanced 4WD System", "Digital Dashboard", "Premium Audio", "Dual Zone Climate", "Enhanced Safety Features", "Custom Lighting"],
    showOnHome: true,
    featured: true,
    ar: {
      typeLabel: "طرق وعرة",
      transmission: "CVT رياضي",
      fuelType: "بنزين ممتاز",
      description:
        "قمة الفخامة على الطرق الوعرة، تجمع كان-آم إكس آر إس إيليت بين قوة لا مثيل لها وراحة فائقة. كل تفصيل فيها مصمم لمن يطلبون الأفضل.",
      features: ["باقة الأداء إيليت", "مقاعد جلدية فاخرة", "نظام دفع رباعي متقدم", "لوحة عدادات رقمية", "نظام صوت ممتاز", "تكييف ثنائي المنطقة", "مزايا أمان محسّنة", "إضاءة مخصصة"],
    },
  },
  {
    slug: "can-am-x-rs-sport",
    name: "Can-Am X RS Sport",
    brand: "Can-Am",
    categories: ["off-road"],
    typeLabel: "Off-Road",
    description:
      "Perfect for adventure seekers, the Can-Am X RS Sport offers an excellent balance of performance and value. Ideal for first-time desert explorers and experienced riders alike.",
    images: [M("buggy-4"), M("buggy-7"), M("buggy-1")],
    seats: 4,
    horsepower: 180,
    engine: "850cc Sport",
    transmission: "CVT Standard",
    topSpeed: "115 km/h",
    acceleration: "0-100 in 6.2s",
    fuelType: "Regular Petrol",
    year: 2023,
    pricePerHour: 950,
    pricePerDay: 6500,
    features: ["Sport-Tuned Engine", "All-Terrain Tires", "Reinforced Frame", "Basic Roll Cage", "USB Charging", "Air Conditioning", "Cup Holders", "Cargo Space"],
    showOnHome: true,
    ar: {
      typeLabel: "طرق وعرة",
      transmission: "CVT قياسي",
      fuelType: "بنزين عادي",
      description:
        "مثالية لعشاق المغامرة، تقدم كان-آم إكس آر إس سبورت توازناً ممتازاً بين الأداء والقيمة. مناسبة لمن يستكشفون الصحراء لأول مرة وللسائقين ذوي الخبرة على حد سواء.",
      features: ["محرك رياضي", "إطارات لجميع التضاريس", "هيكل مقوّى", "قفص حماية أساسي", "شحن USB", "تكييف هواء", "حاملات أكواب", "مساحة للأمتعة"],
    },
  },
  {
    slug: "can-am-maverick-r-s",
    name: "CAN-AM MAVERICK R-S",
    brand: "Can-Am",
    categories: ["off-road"],
    typeLabel: "Desert Buggy",
    tagline: "Premium 4-Seater Beast",
    description:
      "Experience Dubai's desert like never before with our Can-Am Maverick R, the most powerful and advanced buggy in its class. Built for adrenaline, safety & extreme performance.",
    images: [M("buggy-5"), M("buggy-1"), M("buggy-6")],
    video: "/videos/buggy-action.mp4",
    seats: 4,
    horsepower: 240,
    price30Min: 850,
    price60Min: 1600,
    features: ["240 HP Engine", "4 Seater", "Roll Cage", "GPS Tracking", "Pro Guide"],
    featured: true,
    ar: {
      typeLabel: "باجي صحراوي",
      tagline: "وحش فاخر بأربعة مقاعد",
      description:
        "اكتشف صحراء دبي كما لم تفعل من قبل مع كان-آم مافريك R، أقوى وأحدث باجي في فئتها. صُممت للإثارة والأمان والأداء الفائق.",
      features: ["محرك 240 حصاناً", "4 مقاعد", "قفص حماية", "تتبع GPS", "مرشد محترف"],
    },
  },
  {
    slug: "can-am-maverick-x3-x-rs",
    name: "CAN-AM MAVERICK X3 X RS",
    brand: "Can-Am",
    categories: ["off-road"],
    typeLabel: "Desert Buggy",
    tagline: "Turbo RR 2-Seater",
    description:
      "The Maverick X3 X RS Turbo RR is a high-performance dune buggy designed for extreme off-road adventures. With 200 HP, long-travel suspension, and a wide racing stance, it delivers top-tier stability and power.",
    images: [M("buggy-7"), M("buggy-4"), M("buggy-2")],
    video: "/videos/buggy-action.mp4",
    seats: 2,
    horsepower: 200,
    price30Min: 750,
    price60Min: 1200,
    features: ["200 HP Turbo", "2 Seater", "Racing Suspension", "Wide Stance", "Safety Gear"],
    ar: {
      typeLabel: "باجي صحراوي",
      tagline: "تيربو RR بمقعدين",
      description:
        "مافريك X3 X RS تيربو RR باجي كثبان عالية الأداء مصممة لمغامرات الطرق الوعرة القصوى. بقوة 200 حصان وتعليق طويل المدى ووقفة سباق عريضة، تقدم ثباتاً وقوة من الطراز الأول.",
      features: ["تيربو 200 حصان", "مقعدان", "تعليق سباق", "وقفة عريضة", "معدات أمان"],
    },
  },
];

export const TRANSFERS = [
  {
    slug: "business",
    icon: "🚗",
    name: "Business Class",
    vehicles: "Mercedes E-Class / BMW 5 Series",
    description: "Premium comfort for business travelers",
    passengers: 3,
    luggage: 3,
    price: 280,
    featured: false,
    features: ["Meet & Greet", "Flight Tracking", "60 Min Free Waiting", "WiFi", "Bottled Water", "Phone Charger"],
    ar: {
      name: "درجة رجال الأعمال",
      vehicles: "مرسيدس الفئة E / بي إم دبليو الفئة 5",
      description: "راحة فاخرة لمسافري الأعمال",
      features: ["الاستقبال والترحيب", "تتبع الرحلة", "60 دقيقة انتظار مجاني", "واي فاي", "مياه معبأة", "شاحن هاتف"],
    },
  },
  {
    slug: "first-class",
    icon: "🌟",
    name: "First Class",
    vehicles: "Mercedes S-Class / BMW 7 Series",
    description: "Ultimate luxury airport experience",
    passengers: 3,
    luggage: 3,
    price: 450,
    featured: true,
    features: ["VIP Meet & Greet", "Flight Tracking", "90 Min Free Waiting", "WiFi", "Refreshments", "Newspaper", "Privacy Partition"],
    ar: {
      name: "الدرجة الأولى",
      vehicles: "مرسيدس الفئة S / بي إم دبليو الفئة 7",
      description: "تجربة مطار فاخرة بلا حدود",
      features: ["استقبال VIP", "تتبع الرحلة", "90 دقيقة انتظار مجاني", "واي فاي", "مرطبات", "صحف", "حاجز خصوصية"],
    },
  },
  {
    slug: "royal-vip",
    icon: "👑",
    name: "Royal VIP",
    vehicles: "Rolls Royce / Bentley",
    description: "The pinnacle of luxury transfers",
    passengers: 3,
    luggage: 3,
    price: 850,
    featured: false,
    features: ["Red Carpet Welcome", "Personal Concierge", "Champagne Service", "120 Min Free Waiting", "Executive Lounge Access", "Privacy Partition"],
    ar: {
      name: "رويال VIP",
      vehicles: "رولز رويس / بنتلي",
      description: "قمة الفخامة في خدمات التوصيل",
      features: ["استقبال بالسجادة الحمراء", "كونسيرج شخصي", "خدمة الشمبانيا", "120 دقيقة انتظار مجاني", "دخول صالة كبار الزوار", "حاجز خصوصية"],
    },
  },
  {
    slug: "family-group",
    icon: "👨‍👩‍👧‍👦",
    name: "Family & Group",
    vehicles: "Mercedes V-Class / Range Rover",
    description: "Spacious luxury for families",
    passengers: 7,
    luggage: 7,
    price: 480,
    featured: false,
    features: ["Meet & Greet", "Flight Tracking", "60 Min Free Waiting", "Child Seats Available", "Extra Luggage Space", "WiFi"],
    ar: {
      name: "العائلات والمجموعات",
      vehicles: "مرسيدس الفئة V / رنج روفر",
      description: "فخامة واسعة للعائلات",
      features: ["الاستقبال والترحيب", "تتبع الرحلة", "60 دقيقة انتظار مجاني", "مقاعد أطفال متاحة", "مساحة إضافية للأمتعة", "واي فاي"],
    },
  },
];

export const TESTIMONIALS = [
  {
    authorName: "Ahmed Al-Rashid",
    location: "Saudi Arabia",
    avatar: "🇸🇦",
    body: "Rented a Lamborghini for my Dubai trip - absolutely flawless experience. The car was pristine!",
    vehicleLabel: "Lamborghini Huracán",
    placements: ["luxury-cars"],
    ar: { location: "السعودية", body: "استأجرت لامبورغيني لرحلتي إلى دبي - تجربة مثالية تماماً. السيارة كانت بحالة ممتازة!", vehicleLabel: "لامبورغيني هوراكان" },
  },
  {
    authorName: "Michael Thompson",
    location: "United Kingdom",
    avatar: "🇬🇧",
    body: "The G63 exceeded all expectations. Perfect for exploring Dubai in ultimate style.",
    vehicleLabel: "Mercedes G63 AMG",
    placements: ["luxury-cars"],
    ar: { location: "المملكة المتحدة", body: "فاقت G63 كل التوقعات. مثالية لاستكشاف دبي بأرقى أسلوب.", vehicleLabel: "مرسيدس G63 AMG" },
  },
  {
    authorName: "Chen Wei",
    location: "China",
    avatar: "🇨🇳",
    body: "Best luxury car rental in Dubai! The BMW M4 made our trip unforgettable.",
    vehicleLabel: "BMW M4 Competition",
    placements: ["luxury-cars"],
    ar: { location: "الصين", body: "أفضل شركة لتأجير السيارات الفاخرة في دبي! جعلت بي إم دبليو M4 رحلتنا لا تُنسى.", vehicleLabel: "بي إم دبليو M4 كومبتيشن" },
  },
  {
    authorName: "Sarah M.",
    location: "UK",
    avatar: "S",
    body: "Absolutely breathtaking! The dune bashing was thrilling and the BBQ dinner under the stars was magical.",
    placements: ["desert-safari"],
    ar: { location: "المملكة المتحدة", body: "مذهلة حقاً! كانت قيادة الكثبان مثيرة وعشاء الشواء تحت النجوم ساحراً." },
  },
  {
    authorName: "Ahmed K.",
    location: "UAE",
    avatar: "A",
    body: "Best safari experience in Dubai. Professional team, amazing food, and unforgettable entertainment.",
    placements: ["desert-safari"],
    ar: { location: "الإمارات", body: "أفضل تجربة سفاري في دبي. فريق محترف وطعام رائع وعروض لا تُنسى." },
  },
  {
    authorName: "Lisa Chen",
    location: "USA",
    avatar: "L",
    body: "Worth every dirham! From pickup to drop-off, everything was perfectly organized. Highly recommend!",
    placements: ["desert-safari"],
    ar: { location: "الولايات المتحدة", body: "تستحق كل درهم! من الاستلام حتى التوصيل، كان كل شيء منظماً بإتقان. أنصح بها بشدة!" },
  },
];
