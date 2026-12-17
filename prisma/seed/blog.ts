/**
 * The six articles listed on boganti.com. The old site showed only titles
 * and excerpts; the full articles are written here. Slugs, authors and dates
 * are kept so existing links keep working.
 */
const M = (name: string) => `/media/${name}.jpg`;

export type SeedPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  publishedAt: string;
  readMinutes: number;
  coverImage: string;
  featured?: boolean;
  seoTitle: string;
  seoDescription: string;
  content: string;
  ar: { title: string; excerpt: string; category: string; seoTitle: string; seoDescription: string };
};

export const POSTS: SeedPost[] = [
  {
    slug: "top-10-luxury-cars-dubai-2024",
    title: "Top 10 Luxury Cars to Rent in Dubai 2024",
    excerpt:
      "Discover the most sought-after luxury vehicles for your Dubai adventure. From Lamborghini to Rolls Royce, find your perfect ride.",
    category: "Luxury Cars",
    author: "Ahmed Hassan",
    publishedAt: "2024-12-05T09:00:00+04:00",
    readMinutes: 5,
    coverImage: M("dubai-luxury-car"),
    featured: true,
    seoTitle: "Top 10 Luxury Cars to Rent in Dubai",
    seoDescription:
      "The ten luxury cars our guests book most in Dubai, from the Lamborghini Huracán Spyder to the Rolls-Royce Ghost, with prices and what each car is best for.",
    content: `
<p>Dubai is one of the few cities where a Lamborghini outside a hotel lobby barely turns heads, and that is exactly why so many visitors want to drive one here. Wide, smooth roads, a skyline made for photos and year-round sunshine make the city the perfect place to rent the car you have always wanted. These are the ten cars our guests book most often, and what each one is best for.</p>

<h2>1. Lamborghini Huracán EVO Spyder</h2>
<p>Our yellow Huracán EVO Spyder is the car that defines Boganti. A naturally aspirated 5.2-litre V10 with 640 HP sits right behind your head, and with the roof down the sound along Jumeirah Beach Road is unforgettable. <strong>From AED 3,500 per day or AED 800 per hour.</strong></p>

<h2>2. Lamborghini Huracán Spyder (Blue)</h2>
<p>Same V10, same open roof, finished in a deep metallic blue that looks spectacular against Dubai Marina and the Palm. It is the most photographed car in our fleet. <strong>From AED 3,500 per day.</strong></p>

<h2>3. Mercedes-AMG G63</h2>
<p>The G63 is the SUV that Dubai made famous. With 585 HP, five full-size seats and a commanding driving position, it works as well for a family day out as for a business arrival in Downtown. <strong>From AED 2,800 per day.</strong></p>

<h2>4. Rolls-Royce Ghost</h2>
<p>If you want calm rather than drama, the Ghost is the answer. The twin-turbo V12 is almost silent, the Starlight headliner glows above the rear seats and the ride is unbelievably smooth. Weddings, anniversaries and VIP arrivals are its natural home. <strong>From AED 4,000 per day.</strong></p>

<h2>5. Rolls-Royce Cullinan</h2>
<p>The Cullinan brings Rolls-Royce comfort to an SUV, with coach doors and the Viewing Suite seats that fold out of the boot for desert sunsets. <strong>From AED 5,000 per day.</strong></p>

<h2>6. Ferrari 488 Spider</h2>
<p>A mid-engined V8 with 670 HP and a hardtop that folds away in 14 seconds. The Ferrari feels more agile than the Lamborghini and rewards drivers who enjoy precise steering. <strong>From AED 3,200 per day.</strong></p>

<h2>7. McLaren 720S</h2>
<p>Built around a carbon-fibre tub and weighing very little for 720 HP, the 720S is the fastest-feeling car we offer. The dihedral doors make every stop an event. <strong>From AED 4,200 per day.</strong></p>

<h2>8. Lamborghini Urus</h2>
<p>The Urus gives you Lamborghini performance with five seats and a usable boot, which makes it ideal for couples with luggage or groups of friends. <strong>From AED 2,800 per day.</strong></p>

<h2>9. BMW M4 Competition Convertible</h2>
<p>A four-seat convertible with 503 HP and all-wheel drive. It is our most relaxed open-top car and a great value way to enjoy the Dubai winter with the roof down. <strong>From AED 1,800 per day.</strong></p>

<h2>10. Land Rover Defender Mansory</h2>
<p>A widebody Defender with a hand-trimmed orange interior and seven seats. It is as at home on the sand as it is outside a beach club. <strong>From AED 2,200 per day.</strong></p>

<h2>How to choose</h2>
<ul>
<li><strong>For photos and the full supercar experience:</strong> one of the Huracán Spyders.</li>
<li><strong>For families or groups:</strong> the G63, Urus or Defender Mansory.</li>
<li><strong>For weddings and VIP occasions:</strong> the Rolls-Royce Ghost or Cullinan.</li>
<li><strong>For the best value open-top drive:</strong> the BMW M4 Convertible.</li>
</ul>
<p>Every rental includes full insurance, free delivery anywhere in Dubai and 24/7 support. Tell us your dates on WhatsApp or through the booking form and we will confirm availability within minutes.</p>
`,
    ar: {
      title: "أفضل 10 سيارات فاخرة للإيجار في دبي 2024",
      excerpt: "اكتشف أكثر السيارات الفاخرة طلباً لمغامرتك في دبي. من لامبورغيني إلى رولز رويس، اعثر على سيارتك المثالية.",
      category: "سيارات فاخرة",
      seoTitle: "أفضل 10 سيارات فاخرة للإيجار في دبي",
      seoDescription: "السيارات العشر الأكثر حجزاً لدى ضيوفنا في دبي، من لامبورغيني هوراكان سبايدر إلى رولز رويس غوست، مع الأسعار وما تناسبه كل سيارة.",
    },
  },
  {
    slug: "ultimate-dubai-desert-safari-guide",
    title: "Ultimate Dubai Desert Safari Guide",
    excerpt:
      "Everything you need to know about desert safari experiences. Tips, best times to visit, and what to expect on your adventure.",
    category: "Travel Guide",
    author: "Sarah Mitchell",
    publishedAt: "2024-12-03T09:00:00+04:00",
    readMinutes: 8,
    coverImage: M("dubai-desert-safari"),
    seoTitle: "Dubai Desert Safari Guide: Times, Tips & What to Expect",
    seoDescription:
      "Morning, evening or overnight? Our complete Dubai desert safari guide covers the best season, what to wear, what is included and who should skip dune bashing.",
    content: `
<p>No trip to Dubai is complete without an evening in the desert. Within an hour of the city the towers disappear and you are surrounded by red-gold dunes, total silence and one of the most beautiful sunsets you will ever see. This guide explains which safari to choose and how to make the most of it.</p>

<h2>Which safari should you choose?</h2>
<h3>Evening desert safari</h3>
<p>The classic and by far the most popular. Pickup is around 3:00 PM, you reach the dunes for dune bashing in the late afternoon, watch the sunset, then spend the evening at a desert camp with camel rides, henna, sandboarding, a BBQ buffet and live shows including the fire show and Tanura dance. You are back at your hotel around 10:00 PM. Our Evening Desert Safari starts from AED 250.</p>
<h3>Morning desert safari</h3>
<p>Ideal if your evenings are already booked or you prefer cooler air. Pickup is around 5:30 AM so you catch the sunrise over the dunes, followed by dune bashing, a camel ride, sandboarding and Arabic coffee with dates. It is shorter and quieter, and from AED 200 it is our best value option.</p>
<h3>Overnight desert safari</h3>
<p>Everything in the evening safari plus a night in a luxury tent, stargazing far from the city lights, a traditional breakfast and a morning camel trek. If you have never seen the Milky Way, this is your chance.</p>
<h3>Buggy adventure</h3>
<p>If you want to drive rather than be driven, our Can-Am Maverick buggies give you 200 to 240 HP and a professional guide leading the way across the dunes, in 30 or 60 minute sessions.</p>

<h2>When is the best time to go?</h2>
<p>Safaris run all year. October to April is the most comfortable season, with warm afternoons and cool evenings in the camp. From May to September the dunes are very hot in the afternoon, so morning safaris and later evening sessions are more pleasant.</p>

<h2>What to wear and bring</h2>
<ul>
<li>Light, loose clothing that covers your shoulders and knees.</li>
<li>Closed shoes or sandals you do not mind filling with sand.</li>
<li>Sunglasses, sunscreen and a light jacket for winter evenings.</li>
<li>A fully charged phone or camera. The sunset photos are worth it.</li>
</ul>

<h2>Is dune bashing safe?</h2>
<p>Our drivers are trained desert drivers and every vehicle has a roll cage and seatbelts. Dune bashing is a bumpy ride, though, so we do not recommend it for pregnant guests, anyone with back or neck problems or a heart condition, or very young children. Tell us when you book and we will arrange a gentle drive straight to camp instead.</p>

<h2>What is included?</h2>
<p>With Boganti, hotel pickup and drop-off, dune bashing, camel ride, sandboarding, henna, BBQ dinner, soft drinks and all the camp entertainment are included in the evening safari price. There are no hidden extras at the camp.</p>

<h2>Book with confidence</h2>
<p>All our safaris have free cancellation up to 24 hours before pickup and instant confirmation on WhatsApp. Send us your hotel and preferred date and we will take care of everything else.</p>
`,
    ar: {
      title: "الدليل الشامل لسفاري صحراء دبي",
      excerpt: "كل ما تحتاج معرفته عن تجارب سفاري الصحراء. نصائح وأفضل الأوقات للزيارة وما يمكن توقعه في مغامرتك.",
      category: "دليل السفر",
      seoTitle: "دليل سفاري صحراء دبي: الأوقات والنصائح وما يمكن توقعه",
      seoDescription: "صباحي أم مسائي أم مبيت؟ دليلنا الشامل لسفاري صحراء دبي يغطي أفضل موسم وما ترتديه وما هو مشمول ومن يجب أن يتجنب التطعيس.",
    },
  },
  {
    slug: "vip-airport-transfer-dubai",
    title: "VIP Airport Transfer: First Impressions Matter",
    excerpt:
      "Why choosing a luxury airport transfer sets the tone for your entire Dubai experience. Premium service from touchdown.",
    category: "VIP Services",
    author: "Omar Al-Rashid",
    publishedAt: "2024-12-01T09:00:00+04:00",
    readMinutes: 4,
    coverImage: M("dubai-airport-transfer"),
    seoTitle: "VIP Airport Transfer in Dubai: Why It Is Worth It",
    seoDescription:
      "Flight tracking, meet and greet, free waiting time and a luxury car at the kerb. How a VIP airport transfer in Dubai works and which class to choose.",
    content: `
<p>After a long flight, the last thing you want is a taxi queue or a driver you cannot find. A VIP airport transfer means someone is waiting for you when you land, your luggage is taken care of and a cool, quiet car is ready outside the terminal. It sets the tone for the whole trip.</p>

<h2>How it works</h2>
<ol>
<li><strong>You send us your flight number.</strong> We track the flight in real time, so if you land early or late your driver adjusts automatically.</li>
<li><strong>Meet and greet.</strong> Your chauffeur waits in the arrivals hall with a name board and helps with your luggage.</li>
<li><strong>Free waiting time.</strong> Business Class includes 60 minutes of free waiting, First Class 90 minutes and Royal VIP 120 minutes, so a slow immigration queue is never a problem.</li>
<li><strong>Straight to your door.</strong> Water, WiFi and phone charging are on board, and your driver knows the fastest route to your hotel or villa.</li>
</ol>

<h2>Which class is right for you?</h2>
<ul>
<li><strong>Business Class (from AED 280):</strong> Mercedes E-Class or BMW 5 Series. Comfortable and efficient for up to three passengers.</li>
<li><strong>First Class (from AED 450):</strong> Mercedes S-Class or BMW 7 Series with a privacy partition and refreshments. Our most popular choice.</li>
<li><strong>Royal VIP (from AED 850):</strong> Rolls-Royce or Bentley with a red-carpet welcome, champagne service and a personal concierge.</li>
<li><strong>Family &amp; Group (from AED 480):</strong> Mercedes V-Class or Range Rover for up to seven passengers, with child seats on request and extra luggage space.</li>
</ul>

<h2>Airports we cover</h2>
<p>We serve Dubai International (DXB, Terminals 1, 2 and 3), Al Maktoum International (DWC), Abu Dhabi (AUH) and Sharjah (SHJ), 24 hours a day.</p>

<h2>Travelling with children</h2>
<p>UAE law requires a suitable child seat for children under four, and children under ten or shorter than 145 cm must not sit in the front. Tell us the ages of your children when you book and the right seats will already be installed when you arrive.</p>

<h2>Book in under a minute</h2>
<p>Send your flight number, arrival time and destination on WhatsApp or through our booking form. You will receive your driver's details before you land.</p>
`,
    ar: {
      title: "التوصيل VIP من المطار: الانطباع الأول مهم",
      excerpt: "لماذا يحدد اختيار التوصيل الفاخر من المطار طابع تجربتك في دبي بالكامل. خدمة مميزة منذ لحظة الهبوط.",
      category: "خدمات VIP",
      seoTitle: "التوصيل VIP من مطار دبي: لماذا يستحق ذلك",
      seoDescription: "تتبع الرحلة والاستقبال والانتظار المجاني وسيارة فاخرة عند الباب. كيف يعمل التوصيل VIP من مطار دبي وأي فئة تختار.",
    },
  },
  {
    slug: "best-supercar-routes-dubai",
    title: "Best Routes for Supercar Driving in Dubai",
    excerpt:
      "From Sheikh Zayed Road to Jebel Hafeet, explore the most scenic and exciting routes for your supercar rental experience.",
    category: "Driving Tips",
    author: "James Anderson",
    publishedAt: "2024-11-28T09:00:00+04:00",
    readMinutes: 6,
    coverImage: M("lambo-blue-palms"),
    seoTitle: "Best Supercar Driving Routes in Dubai and the UAE",
    seoDescription:
      "Six routes that make the most of a supercar rental in Dubai: Jumeirah Beach Road, the Palm, Al Qudra, Hatta, Jebel Jais and Jebel Hafeet, with tips for each.",
    content: `
<p>Renting a supercar in Dubai is only half the experience. Where you drive it is the other half. These are the routes we recommend to guests, from a sunset cruise in the city to a full day in the mountains.</p>

<h2>1. Jumeirah Beach Road</h2>
<p>The classic first drive. Start near Kite Beach, roll past the Burj Al Arab and the beach clubs of Umm Suqeim, and finish at Dubai Marina. Traffic moves slowly in the evening, which is perfect for a convertible with the roof down and for being seen.</p>

<h2>2. Palm Jumeirah and the Crescent</h2>
<p>Drive the trunk of the Palm, through the tunnel to the Crescent and up to Atlantis. The views back towards the Marina skyline at sunset are some of the best photo spots in the city.</p>

<h2>3. Downtown and Sheikh Zayed Road at night</h2>
<p>The towers of Sheikh Zayed Road are spectacular after dark. Loop around Downtown, past the Burj Khalifa and Dubai Mall, then up to the Museum of the Future. Remember that Sheikh Zayed Road is heavily monitored by speed cameras.</p>

<h2>4. Al Qudra Road</h2>
<p>Just 30 minutes from the city, Al Qudra Road runs through the desert past lakes, cycle tracks and wildlife. It is quiet early in the morning, and the long straight road shows off a car's comfort at cruising speed.</p>

<h2>5. Hatta Road and the Hajar Mountains</h2>
<p>The road to Hatta changes from flat desert to rocky mountains in about an hour. Stop at Hatta Dam for kayaking and photos, then enjoy the twisting mountain sections on the way back.</p>

<h2>6. Jebel Jais and Jebel Hafeet</h2>
<p>For a full-day adventure, Jebel Jais in Ras Al Khaimah climbs to the UAE's highest peak, and Jebel Hafeet near Al Ain has about 12 km of smooth road with 60 bends. Both are among the best driving roads in the region. Start early to avoid the heat and the weekend crowds.</p>

<h2>Tips for a great drive</h2>
<ul>
<li>Plan the route around sunrise or sunset for cooler air and the best light.</li>
<li>Speed limits are clearly marked and enforced by cameras; respect them.</li>
<li>Salik toll gates in Dubai charge automatically to the car; tolls are added to your final bill.</li>
<li>For longer trips, ask us about our daily mileage allowance and a full tank at delivery.</li>
</ul>
<p>Want a ready-made route? Our <a href="/supercars">Dubai Supercar Experience</a> includes a planned route, a professional photographer and refreshments.</p>
`,
    ar: {
      title: "أفضل الطرق لقيادة السيارات الخارقة في دبي",
      excerpt: "من شارع الشيخ زايد إلى جبل حفيت، استكشف أجمل الطرق وأكثرها إثارة لتجربة استئجار سيارتك الخارقة.",
      category: "نصائح القيادة",
      seoTitle: "أفضل طرق قيادة السيارات الخارقة في دبي والإمارات",
      seoDescription: "ستة طرق تحقق أقصى استفادة من استئجار سيارة خارقة في دبي: شارع جميرا والنخلة والقدرة وحتا وجبل جيس وجبل حفيت، مع نصائح لكل منها.",
    },
  },
  {
    slug: "family-dubai-tours-luxury-suv",
    title: "Family-Friendly Dubai Tours with Luxury SUVs",
    excerpt:
      "Plan the perfect family vacation with our guide to Dubai attractions and the best luxury SUVs for comfortable family travel.",
    category: "Family Travel",
    author: "Emma Thompson",
    publishedAt: "2024-11-25T09:00:00+04:00",
    readMinutes: 7,
    coverImage: M("g-wagon-blue-side"),
    seoTitle: "Family Dubai Tours with a Luxury SUV: A Practical Guide",
    seoDescription:
      "A family itinerary for Dubai with the best kid-friendly attractions, the right luxury SUV for your group, child seat rules and tips for travelling in comfort.",
    content: `
<p>Dubai is one of the most family-friendly cities in the world, but its attractions are spread out and the summer heat is real. A spacious luxury SUV with a driver who knows the city turns a tiring day of taxis into a relaxed adventure. Here is how to plan it.</p>

<h2>Choosing the right SUV</h2>
<ul>
<li><strong>Up to 5 people:</strong> the Mercedes-AMG G63 or Range Rover Autobiography LWB. The Range Rover's long wheelbase gives rear passengers extra legroom.</li>
<li><strong>Up to 7 people:</strong> the Land Rover Defender Mansory, with seven seats and room for six bags.</li>
<li><strong>Up to 8 people:</strong> the Cadillac Escalade ESV, with rear entertainment screens and space for eight bags.</li>
<li><strong>For a special occasion:</strong> the Rolls-Royce Cullinan or Bentley Bentayga.</li>
</ul>

<h2>A one-day family itinerary</h2>
<h3>Morning: Downtown Dubai</h3>
<p>Start early at the Burj Khalifa observation decks before the queues build, then explore the Dubai Mall aquarium and the indoor attractions while it is hot outside.</p>
<h3>Afternoon: The Palm and Atlantis</h3>
<p>Drive along the Palm Jumeirah to Atlantis for the aquarium or the water park, with lunch on the boardwalk.</p>
<h3>Evening: Marina sunset</h3>
<p>Finish with a walk along Dubai Marina or JBR beach at sunset, and dinner with a view.</p>

<h2>Seasonal favourites</h2>
<p>Between roughly October and May, the Dubai Miracle Garden and Global Village are open and are huge hits with children. In summer, plan around indoor attractions and keep outdoor activities for the morning and evening.</p>

<h2>Child seats and safety</h2>
<p>UAE law requires a suitable child seat for children under four, and children under ten or shorter than 145 cm must not ride in the front seat. All Boganti family bookings include complimentary Maxi-Cosi or Britax seats for every age, installed before pickup. Just tell us your children's ages.</p>

<h2>Little extras that make a difference</h2>
<ul>
<li>Cold water, juice boxes and healthy snacks on board.</li>
<li>Multi-zone climate control so everyone stays comfortable.</li>
<li>Rear screens, WiFi and tablets for longer drives.</li>
<li>A flexible schedule, with stops whenever the family needs them.</li>
</ul>

<h2>Ready-made family packages</h2>
<p>Our <a href="/family-cars">Royal Dubai Family Tour</a> covers the Burj Khalifa, Dubai Mall, the Palm, Atlantis and a Marina sunset in eight hours with a G63, a professional driver and child seats included.</p>
`,
    ar: {
      title: "جولات عائلية في دبي بسيارات دفع رباعي فاخرة",
      excerpt: "خطط لعطلة عائلية مثالية مع دليلنا لمعالم دبي وأفضل سيارات الدفع الرباعي الفاخرة لسفر عائلي مريح.",
      category: "سفر العائلات",
      seoTitle: "جولات عائلية في دبي بسيارة دفع رباعي فاخرة: دليل عملي",
      seoDescription: "برنامج عائلي في دبي مع أفضل المعالم المناسبة للأطفال والسيارة المناسبة لمجموعتك وقواعد مقاعد الأطفال ونصائح للسفر المريح.",
    },
  },
  {
    slug: "dubai-car-rental-pricing-guide-2024",
    title: "Dubai Car Rental: Complete Pricing Guide 2024",
    excerpt:
      "Understand luxury car rental pricing in Dubai. Compare rates, understand deposits, and get the best value for your money.",
    category: "Pricing Guide",
    author: "Ahmed Hassan",
    publishedAt: "2024-11-22T09:00:00+04:00",
    readMinutes: 10,
    coverImage: M("car-rental-hero"),
    seoTitle: "Luxury Car Rental Prices in Dubai: Complete Guide",
    seoDescription:
      "What a luxury car rental in Dubai really costs: daily, weekly and monthly rates, hourly supercar hire, deposits, Salik tolls, fuel and how to get the best value.",
    content: `
<p>Luxury car rental prices in Dubai vary a lot, and the headline daily rate is only part of the story. This guide explains how pricing works, what is included and how to get the best value from your rental.</p>

<h2>Typical daily rates at Boganti</h2>
<table>
<thead><tr><th>Car</th><th>Per day</th><th>Per hour</th></tr></thead>
<tbody>
<tr><td>Cadillac Escalade ESV</td><td>AED 1,600</td><td>AED 320</td></tr>
<tr><td>BMW M4 Competition Convertible</td><td>AED 1,800</td><td>AED 400</td></tr>
<tr><td>Land Rover Defender Mansory</td><td>AED 2,200</td><td>AED 450</td></tr>
<tr><td>Mercedes-AMG G63</td><td>AED 2,800</td><td>AED 600</td></tr>
<tr><td>Lamborghini Huracán Spyder</td><td>AED 3,500</td><td>AED 800</td></tr>
<tr><td>Rolls-Royce Ghost</td><td>AED 4,000</td><td>AED 900</td></tr>
<tr><td>Rolls-Royce Cullinan</td><td>AED 5,000</td><td>AED 1,000</td></tr>
</tbody>
</table>
<p>Daily rentals across the fleet start from AED 200, so there is a car for every budget.</p>

<h2>Hourly, daily, weekly or monthly?</h2>
<ul>
<li><strong>Hourly</strong> is ideal for a photoshoot, an arrival or a short drive in a supercar you may never get to drive again.</li>
<li><strong>Daily</strong> (24 hours) gives you the car for a full day and night, including delivery and collection.</li>
<li><strong>Weekly</strong> packages start from AED 1,200 and add free airport pickup and a complimentary upgrade when available.</li>
<li><strong>Monthly</strong> plans start from AED 4,000 and include a dedicated account manager.</li>
</ul>

<h2>What is included</h2>
<p>Every Boganti rental includes full insurance, free delivery and collection anywhere in Dubai, and 24/7 support. There are no hidden booking fees.</p>

<h2>What is not included</h2>
<ul>
<li><strong>Fuel:</strong> the car is delivered with fuel and should be returned at the same level.</li>
<li><strong>Salik tolls:</strong> Dubai's road tolls are charged automatically to the car and added to your final bill at cost.</li>
<li><strong>Traffic fines:</strong> any speeding or parking fines during your rental are the driver's responsibility.</li>
<li><strong>Security deposit:</strong> a refundable deposit is held for the rental period. The amount depends on the car, and we confirm it before you book.</li>
</ul>

<h2>Paying for your rental</h2>
<p>We accept cash on delivery, credit and debit cards, and bank transfer. Nothing is charged online when you send a booking request; our team confirms availability and the final price with you first.</p>

<h2>Five ways to get the best value</h2>
<ol>
<li>Book weekdays: weekend demand pushes availability down for the most popular cars.</li>
<li>Consider a weekly package if you are staying five days or more.</li>
<li>Choose hourly hire for a supercar photoshoot instead of a full day.</li>
<li>Combine your rental with an airport transfer or desert safari and ask about a package price.</li>
<li>Book early for December, New Year and Eid, when the fleet sells out fastest.</li>
</ol>
<p>Have a budget in mind? Message us on WhatsApp and we will suggest the best car for it.</p>
`,
    ar: {
      title: "تأجير السيارات في دبي: دليل الأسعار الشامل 2024",
      excerpt: "افهم أسعار تأجير السيارات الفاخرة في دبي. قارن الأسعار وافهم التأمين المسترد واحصل على أفضل قيمة لأموالك.",
      category: "دليل الأسعار",
      seoTitle: "أسعار تأجير السيارات الفاخرة في دبي: دليل شامل",
      seoDescription: "التكلفة الحقيقية لاستئجار سيارة فاخرة في دبي: الأسعار اليومية والأسبوعية والشهرية والإيجار بالساعة والتأمين والسالك والوقود وكيفية الحصول على أفضل قيمة.",
    },
  },
];
