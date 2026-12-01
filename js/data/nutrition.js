/**
 * AVERO — Educational Nutrition, Important Nutrients & Everyday Indian Home Food Guide
 * By RaynTech
 *
 * Strictly educational guidance without calorie counting, weight-loss prescriptions,
 * diagnostic claims, or restrictive "good vs bad" labels.
 */

export const NUTRITION_LIMITATION_NOTICE =
  "General educational guidance based on familiar home foods. No single food provides every nutrient the body needs, and exact nutrient values depend on recipe, oil, herbs, and serving size.";

export const DIET_TYPE_OPTIONS = Object.freeze([
  { id: "no_preference", label: "No Preference (Show All Suitable Foods)" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "eggetarian", label: "Vegetarian + Eggs" },
  { id: "non_vegetarian", label: "Includes Meat / Fish" }
]);

export const COMMON_ALLERGIES = Object.freeze([
  "dairy",
  "eggs",
  "nuts",
  "peanuts",
  "gluten",
  "soy",
  "fish",
  "shellfish"
]);

export const MEAL_SLOTS = Object.freeze([
  "Breakfast",
  "Lunch",
  "Evening Snack",
  "Dinner"
]);

/**
 * 7 foundational nutrients explained in plain, encouraging language with real home foods.
 */
export const NUTRIENT_GUIDE = Object.freeze([
  {
    id: "nutrient-protein",
    name: "Protein",
    shortRole: "Supports muscle development and normal body functions.",
    whyUseful:
      "Helps build and repair muscles, everyday tissues, enzymes, and keeps meals feeling satisfying after movement.",
    foodExamples: ["Dal", "Chickpeas", "Rajma", "Eggs", "Milk", "Curd", "Paneer", "Fish"],
    everydaySourcesText: "Dal, chickpeas, rajma, eggs, milk, curd, paneer, and fish",
    simplePairingTip:
      "Pairing grains like rice or roti with dal, rajma, paneer, curd, or eggs rounds out everyday protein naturally.",
    variationNote:
      "Plant protein sources like dal, beans, and sprouts work comfortably alongside traditional household dishes.",
    verifiedImage: "./assets/images/food/nutrient-protein.jpg",
    imageAlt: "Fresh paneer cubes arranged on a woven mat, representing everyday dietary protein sources"
  },
  {
    id: "nutrient-carbohydrates",
    name: "Carbohydrates",
    shortRole: "Provide energy for everyday activities.",
    whyUseful:
      "Your body and brain's primary everyday fuel for walking, working, studying, and staying active during exercise.",
    foodExamples: ["Rice", "Roti", "Idli", "Dosa", "Oats", "Potatoes"],
    everydaySourcesText: "Rice, roti, idli, dosa, oats, and potatoes",
    simplePairingTip:
      "Combining staple carbohydrates like rice or chapati with vegetables and a protein source keeps energy steady.",
    variationNote:
      "Whole grains and traditional fermented batters such as idli and dosa offer gentle everyday fuel.",
    verifiedImage: "./assets/images/food/nutrient-carbohydrates.jpg",
    imageAlt: "A clean bowl of steamed white rice, a staple Indian carbohydrate source"
  },
  {
    id: "nutrient-fats",
    name: "Healthy Fats",
    shortRole: "Support normal body functions and help absorb certain vitamins.",
    whyUseful:
      "Provide concentrated energy, cushion joints and cells, and help the body absorb fat-soluble vitamins from meals.",
    foodExamples: ["Nuts", "Seeds", "Groundnuts", "Cooking oils"],
    everydaySourcesText: "Nuts, seeds, groundnuts, and everyday cooking oils",
    simplePairingTip:
      "A small handful of groundnuts or nuts, or modest homestyle tadka in cooking oil, supports vitamin absorption.",
    variationNote:
      "Moderation comes naturally with measured spoons of household cooking oils, seeds, and soaked nuts.",
    verifiedImage: "./assets/images/food/nutrient-fats.jpg",
    imageAlt: "Wooden platter with almonds, walnuts, cashews, pistachios, seeds, and groundnuts"
  },
  {
    id: "nutrient-vitamins",
    name: "Vitamins",
    shortRole: "Support different functions in the body.",
    whyUseful:
      "Quiet helpers involved in energy release, skin and eye health, immune resilience, and everyday tissue recovery.",
    foodExamples: ["Fruits", "Carrots", "Leafy vegetables", "Tomatoes"],
    everydaySourcesText: "Seasonal fruits, carrots, leafy vegetables, and tomatoes",
    simplePairingTip:
      "Adding colourful sabzi, sliced tomatoes, carrots, or a bowl of fresh fruit helps cover different vitamins across the week.",
    variationNote:
      "Different colours of vegetables and seasonal local fruits carry complementary natural vitamins.",
    verifiedImage: "./assets/images/food/nutrient-vitamins.jpg",
    imageAlt: "Fresh market basket of carrots, tomatoes, bananas, green leafy vegetables, and fruits"
  },
  {
    id: "nutrient-minerals",
    name: "Minerals",
    shortRole: "Important for bones, muscles, blood and other body functions.",
    whyUseful:
      "Essential building blocks supporting bone strength, healthy muscle contraction, oxygen transport in blood, and fluid balance.",
    foodExamples: ["Milk", "Curd", "Leafy vegetables", "Beans", "Nuts"],
    everydaySourcesText: "Milk, curd, leafy vegetables, beans, and nuts",
    simplePairingTip:
      "Including spinach or other greens, a small bowl of curd or milk, rajma/beans, or a few nuts supports daily minerals.",
    variationNote:
      "Both plant sources like greens, beans, and almonds and animal milk products supply important minerals.",
    verifiedImage: "./assets/images/food/nutrient-minerals.jpg",
    imageAlt: "Whole and shelled almonds providing natural household minerals"
  },
  {
    id: "nutrient-fibre",
    name: "Fibre",
    shortRole: "Supports digestion.",
    whyUseful:
      "Helps food move smoothly through digestion, feeds beneficial gut bacteria, and promotes comfortable fullness after eating.",
    foodExamples: ["Vegetables", "Fruits", "Whole grains", "Beans"],
    everydaySourcesText: "Vegetables, fresh fruits, whole grains, and beans",
    simplePairingTip:
      "Keeping vegetable skins where appropriate, whole-wheat roti, beans, and fresh fruits keeps digestion steady alongside water.",
    variationNote:
      "Pairing fibre-rich foods with plenty of plain water throughout the day helps digestion work smoothly.",
    verifiedImage: "./assets/images/food/nutrient-fibre.jpg",
    imageAlt: "Assortment of whole grains, bananas, apples, carrots, cabbage, and dried beans rich in dietary fibre"
  },
  {
    id: "nutrient-water",
    name: "Water",
    shortRole: "Supports hydration and normal body functions.",
    whyUseful:
      "Regulates body temperature during movement, carries nutrients between cells, lubricates joints, and aids digestion.",
    foodExamples: ["Drinking water", "Plain buttermilk", "Clear soups", "Water-rich fruits"],
    everydaySourcesText: "Clean drinking water throughout the day, buttermilk, soups, and juicy fruits",
    simplePairingTip:
      "Sip steady glasses of clean water across morning, work hours, exercise, and meals rather than waiting until very thirsty.",
    variationNote:
      "Needs rise naturally in warm Indian weather or on longer walking and workout days.",
    verifiedImage: "./assets/images/food/nutrient-water.jpg",
    imageAlt: "Clear glass filling with clean drinking water"
  }
]);

/**
 * 26 everyday Indian home food examples organized across Breakfast, Lunch, Evening Snack, and Dinner.
 */
export const FOOD_CATALOG = Object.freeze([
  // ---------------- BREAKFAST (7) ----------------
  {
    id: "idli-sambar",
    name: "Idli with Sambar",
    mealSlots: ["Breakfast"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "steamed fermented rice-urad batter idli, toor dal sambar with carrot, drumstick and tomato",
    generalNutrition: "Gentle steamed energy paired with lentil and vegetable sambar.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Fibre", "Vitamins"],
    balancedDietRole: "Steaming keeps preparation light while combining fermented grain batter with protein-rich lentils and vegetables.",
    preparationMethods: ["Traditional steamed idli and homestyle lentil sambar with light tempering"],
    allergyInfo: "Prepared without wheat, egg, or milk products; check chutney sides separately if allergic to peanuts or coconut.",
    servingDescription: "Typical home serving: 2 to 3 medium idlis with 1 katori warm vegetable sambar.",
    mealComponents: [
      { part: "Idli", provides: "Provides carbohydrates from rice for steady everyday energy and easy digestion from fermentation." },
      { part: "Sambar", provides: "Provides plant protein from toor dal plus fibre, vitamins, and minerals from mixed vegetables." },
      { part: "Together", provides: "A balanced and nourishing meal bringing gentle carbohydrates, protein, and vegetables on one plate." }
    ],
    pairingIdeas: "Enjoy with a spoon of fresh coconut or tomato chutney if desired, plus a glass of plain water.",
    singleFoodDisclaimer: "No single food supplies everything your body uses — varied sambar vegetables add extra vitamins across the week.",
    verifiedImage: "./assets/images/food/idli-sambar.jpg",
    imageAlt: "Steamed South Indian idlis served on a banana leaf with hot vegetable sambar and chutney",
    illustrationKey: "idli"
  },
  {
    id: "dosa-chutney",
    name: "Dosa with Coconut Chutney",
    mealSlots: ["Breakfast"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "fermented rice and urad dal dosa crisp crepe, fresh grated coconut chutney, light chana dal tempering",
    generalNutrition: "Crisp fermented crepe supplying everyday carbohydrates paired with natural fats from fresh coconut.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Healthy Fats"],
    balancedDietRole: "Combines crisp rice-lentil batter with healthy fats in coconut chutney that help make morning meals satisfying.",
    preparationMethods: ["Pan-tawa crisp dosa with minimal cooking oil and freshly ground coconut chutney"],
    allergyInfo: "Prepared without wheat, egg, or milk; verify whether roasted groundnuts were blended into your chutney if peanut-sensitive.",
    servingDescription: "Typical home serving: 1 to 2 medium crisp dosas with 2 tablespoons of fresh coconut chutney.",
    mealComponents: [
      { part: "Dosa", provides: "Provides energy from fermented rice and light plant protein from urad lentils." },
      { part: "Coconut Chutney", provides: "Provides natural fats, subtle minerals, and aromatic flavour with modest tempering." },
      { part: "Together", provides: "A warm morning meal offering steady energy and natural fats; add sambar when extra vegetables are handy." }
    ],
    pairingIdeas: "Pair with a small bowl of vegetable sambar for added fibre and lentils.",
    singleFoodDisclaimer: "Nutrient content depends on dosa crispness, oil brushed on the pan, and coconut chutney portion size.",
    verifiedImage: "./assets/images/food/dosa-chutney.jpg",
    imageAlt: "Golden crisp dosa plated alongside fresh white coconut chutney and sambar",
    illustrationKey: "dosa"
  },
  {
    id: "vegetable-upma",
    name: "Vegetable Upma",
    mealSlots: ["Breakfast"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: ["gluten"],
    ingredientsText: "roasted wheat semolina rava, green peas, chopped carrots, onion, curry leaves, mustard seeds",
    generalNutrition: "Warm savoury breakfast porridge carrying everyday carbohydrates alongside colourful diced vegetables.",
    importantNutrients: ["Carbohydrates", "Vitamins", "Fibre", "Healthy Fats"],
    balancedDietRole: "An easy one-pan home breakfast where semolina supplies energy and folded vegetables add vitamins and texture.",
    preparationMethods: ["Dry-roasted rava cooked in water with sauteed vegetables and modest cooking oil"],
    allergyInfo: "Contains wheat semolina (gluten). Check any roasted cashew garnish separately if sensitive to tree nuts.",
    servingDescription: "Typical home serving: 1 medium bowl loaded generously with peas and carrots.",
    mealComponents: [
      { part: "Semolina (Rava)", provides: "Provides gentle, warm carbohydrates to fuel your morning walk or day." },
      { part: "Mixed Vegetables", provides: "Peas, carrots, and onions add vitamins, minerals, and helpful digestive fibre." },
      { part: "Together", provides: "A comforting cooked breakfast balancing soft grains and crisp vegetables." }
    ],
    pairingIdeas: "Serve with plain coconut chutney or a small cup of plain curd (if milk products suit you).",
    singleFoodDisclaimer: "No single dish carries all nutrients — tossing extra peas, beans, or grated carrot adds vegetable variety.",
    verifiedImage: "./assets/images/food/vegetable-upma.jpg",
    imageAlt: "Warm bowl-molded vegetable upma studded with green peas and diced carrots",
    illustrationKey: "upma"
  },
  {
    id: "poha",
    name: "Poha",
    mealSlots: ["Breakfast"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "flattened rice flakes, onions, green peas, turmeric, lemon juice, coriander leaves, mustard seeds",
    generalNutrition: "Light flattened rice dish tempered with vegetables, herbs, and fresh lemon juice.",
    importantNutrients: ["Carbohydrates", "Fibre", "Vitamins", "Minerals"],
    balancedDietRole: "Quick to digest, gentle on the morning appetite, and simple to enrich with peas, onion, and lemon.",
    preparationMethods: ["Lightly rinsed poha tossed with sauteed onions, peas, spices, and fresh lemon juice"],
    allergyInfo: "Wheat-free by nature; omit roasted peanuts or choose plain peas-poha if you avoid groundnuts.",
    servingDescription: "Typical home serving: 1 medium plate of vegetable poha finished with lemon juice and coriander.",
    mealComponents: [
      { part: "Flattened Rice", provides: "Supplies light carbohydrates that feel comfortable even on early mornings." },
      { part: "Peas, Onions & Lemon", provides: "Add dietary fibre, natural vitamin C from fresh lemon, and aromatic flavour." },
      { part: "Together", provides: "An approachable home breakfast balancing gentle energy and fresh vegetable notes." }
    ],
    pairingIdeas: "Pair with soaked sprouts or a small bowl of plain curd if you enjoy milk products.",
    singleFoodDisclaimer: "Exact nutrients change depending on whether peanuts, potatoes, or extra green peas are folded in.",
    verifiedImage: "./assets/images/food/poha.jpg",
    imageAlt: "Golden yellow kanda poha garnished with fresh coriander leaves and pomegranate pearls",
    illustrationKey: "rice_dal"
  },
  {
    id: "pesarattu",
    name: "Pesarattu",
    mealSlots: ["Breakfast"],
    category: "Protein-Rich Lentil Crepe",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "whole green moong dal batter, ginger, cumin, chopped onions, green chillies",
    generalNutrition: "Whole green gram crepe offering naturally high plant protein, dietary fibre, and steady energy.",
    importantNutrients: ["Plant Protein", "Carbohydrates", "Fibre", "Minerals"],
    balancedDietRole: "Replaces refined grains with whole soaked green moong lentils, increasing breakfast protein and fibre.",
    preparationMethods: ["Grind soaked whole green moong with ginger and cook crisp on a warm iron tawa"],
    allergyInfo: "Free from wheat, eggs, nuts, and milk products.",
    servingDescription: "Typical home serving: 1 to 2 golden-green pesarattu crepes with ginger or tomato chutney.",
    mealComponents: [
      { part: "Whole Green Moong Batter", provides: "Provides plant protein, complex carbohydrates, iron/minerals, and gut-friendly fibre." },
      { part: "Ginger, Onion & Cumin", provides: "Adds fresh aromatics and helpful digestive spices without heavy oil." },
      { part: "Together", provides: "A naturally protein-forward home breakfast suited to steady morning fullness." }
    ],
    pairingIdeas: "Traditional pairing is spicy ginger chutney or a small scoop of upma inside.",
    singleFoodDisclaimer: "Nutrient mix varies with batter thickness and tawa oil; no single dish covers every vitamin alone.",
    verifiedImage: "./assets/images/food/pesarattu.jpg",
    imageAlt: "Traditional golden green-gram pesarattu crepe served beside tangy red chutney",
    illustrationKey: "dosa"
  },
  {
    id: "eggs-toast",
    name: "Eggs with Whole-Grain Toast",
    mealSlots: ["Breakfast"],
    category: "Balanced Home Meal",
    dietTypes: ["eggetarian", "non_vegetarian"],
    allergens: ["eggs", "gluten"],
    ingredientsText: "whole eggs cooked gently (boiled, poached, or light scramble), whole-grain wheat toast, pepper",
    generalNutrition: "Complete high-quality protein and natural B-vitamins paired with whole-grain bread fibre.",
    importantNutrients: ["Protein", "Carbohydrates", "Fibre", "Vitamins", "Healthy Fats"],
    balancedDietRole: "Brings together complete egg protein and whole-grain toast for steady sustained focus after morning activity.",
    preparationMethods: ["Boiled, poached, or softly scrambled eggs served on toasted whole-grain bread"],
    allergyInfo: "Contains eggs and wheat gluten.",
    servingDescription: "Typical home serving: 1 to 2 cooked eggs alongside 1 to 2 slices of whole-grain toast.",
    mealComponents: [
      { part: "Eggs", provides: "Provide complete protein for muscles plus healthy fats and essential vitamins in the yolk." },
      { part: "Whole-Grain Toast", provides: "Provides everyday carbohydrates and natural whole-grain fibre." },
      { part: "Together", provides: "A crisp, quick meal delivering balanced protein, energy, and gentle fibre." }
    ],
    pairingIdeas: "Add sliced cucumber, tomato, or a side of fresh seasonal fruit for extra vitamins and colour.",
    singleFoodDisclaimer: "Vitamin content grows further when served alongside fresh fruit or sauteed spinach.",
    verifiedImage: "./assets/images/food/eggs-toast.jpg",
    imageAlt: "Cooked poached egg resting on golden toasted whole-grain bread slice",
    illustrationKey: "eggs"
  },
  {
    id: "oats-milk-fruit",
    name: "Oats with Milk and Fruit",
    mealSlots: ["Breakfast"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "eggetarian", "non_vegetarian"],
    allergens: ["dairy", "gluten"],
    ingredientsText: "rolled whole oats cooked gently in warm milk, sliced banana or seasonal fruit",
    generalNutrition: "Soluble grain fibre cooked in creamy milk paired with natural sweetness and vitamins from fresh fruit.",
    importantNutrients: ["Carbohydrates", "Fibre", "Protein", "Minerals", "Vitamins"],
    balancedDietRole: "Gentle warming breakfast delivering sustained cereal carbohydrates, digestive fibre, calcium-rich milk, and fruit.",
    preparationMethods: ["Simmer rolled oats briefly in warm milk or water and top with fresh fruit slices"],
    allergyInfo: "Contains cow milk products; oats may carry trace wheat cross-contact unless certified wheat-free.",
    servingDescription: "Typical home serving: 1 warm bowl of cooked oats topped with sliced banana or seasonal fruit.",
    mealComponents: [
      { part: "Rolled Oats", provides: "Supply slow-releasing carbohydrates and soluble fibre that supports digestion." },
      { part: "Milk", provides: "Contributes everyday protein and minerals such as calcium." },
      { part: "Fresh Fruit", provides: "Adds natural vitamins, hydration, and light sweetness without refined sugar." }
    ],
    pairingIdeas: "Top with a few crushed walnuts, almonds, or chia seeds for extra healthy fats if liked.",
    singleFoodDisclaimer: "Calcium and protein change based on milk type; no single bowl replaces varied meals later in the day.",
    verifiedImage: "./assets/images/food/oats-milk-fruit.jpg",
    imageAlt: "Warm bowl of cooked oats topped generously with fresh sliced banana",
    illustrationKey: "milk"
  },

  // ---------------- LUNCH (6) ----------------
  {
    id: "rice-dal-veg",
    name: "Rice with Dal and Vegetables",
    mealSlots: ["Lunch"],
    category: "Traditional Balanced Plate",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "steamed rice, cooked yellow toor or moong dal, seasonal dry vegetable sabzi with spices",
    generalNutrition: "Classic complete Indian meal combining grains, lentils, and cooked vegetables.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Fibre", "Vitamins", "Minerals"],
    balancedDietRole: "Grains and lentils complement each other in amino acids while cooked seasonal vegetables supply fibre and vitamins.",
    preparationMethods: ["Steamed rice, pressure-cooked dal with light tempering, and stir-fried seasonal vegetables"],
    allergyInfo: "Contains no wheat, egg, peanuts, or milk components as prepared cleanly at home.",
    servingDescription: "Typical home serving: 1 plate of steamed rice, 1 generous katori dal, and 1 serving of vegetable sabzi.",
    mealComponents: [
      { part: "Rice", provides: "Supplies comforting carbohydrates for daytime mental and physical energy." },
      { part: "Dal (Lentils)", provides: "Adds plant protein, minerals, and warm lentil nourishment." },
      { part: "Vegetables", provides: "Supply dietary fibre, vitamins, and crisp contrast on the plate." }
    ],
    pairingIdeas: "Add a crisp cucumber-tomato salad or sliced onion and lime wedge.",
    singleFoodDisclaimer: "Rotating between toor, moong, masoor, and seasonal vegetables brings broader vitamin diversity.",
    verifiedImage: "./assets/images/food/rice-dal-veg.jpg",
    imageAlt: "Balanced Indian lunch thali featuring steamed rice, yellow dal, vegetable curry, salad, and accompaniments",
    illustrationKey: "rice_dal"
  },
  {
    id: "rice-sambar",
    name: "Rice with Sambar",
    mealSlots: ["Lunch"],
    category: "Traditional Balanced Plate",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "steamed rice, tangy tamarind lentil sambar simmered with vegetables like carrot, onion and okra",
    generalNutrition: "Comforting midday staple mixing steamed rice with vegetable-packed lentil stew.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Fibre", "Vitamins"],
    balancedDietRole: "Brings energy from rice together with warm hydrating sambar cooked with lentils and vegetables.",
    preparationMethods: ["Homestyle tamarind-lentil sambar poured generously over warm steamed rice"],
    allergyInfo: "Naturally wheat-free, nut-free, egg-free, and milk-free.",
    servingDescription: "Typical home serving: 1 medium bowl rice mixed with 1 to 2 katoris vegetable sambar.",
    mealComponents: [
      { part: "Steamed Rice", provides: "Offers smooth, easily digested carbohydrates for everyday tasks." },
      { part: "Sambar", provides: "Combines lentils (protein) with cooked vegetables (vitamins, minerals, and fibre)." },
      { part: "Together", provides: "A warm, satisfying meal combining energy, light protein, and natural vegetable broth." }
    ],
    pairingIdeas: "Pairs naturally with lightly cooked greens (poriyal/keerai) for extra minerals.",
    singleFoodDisclaimer: "Including plenty of vegetables inside your sambar enriches minerals and vitamins noticeably.",
    verifiedImage: "./assets/images/food/rice-sambar.jpg",
    imageAlt: "Fragrant rice plated alongside golden South Indian vegetable sambar and cooling side bowl",
    illustrationKey: "rice_dal"
  },
  {
    id: "roti-veg-curd",
    name: "Roti with Vegetable Curry and Curd",
    mealSlots: ["Lunch"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "eggetarian", "non_vegetarian"],
    allergens: ["gluten", "dairy"],
    ingredientsText: "whole-wheat atta chapatis, home-cooked seasonal vegetable sabzi, bowl of plain curd (dahi)",
    generalNutrition: "Whole-grain flatbread with fibre-rich vegetable curry and cooling fermented curd.",
    importantNutrients: ["Carbohydrates", "Fibre", "Vitamins", "Protein", "Minerals"],
    balancedDietRole: "Sustained whole-wheat energy combined with fresh vegetables and probiotic minerals from fresh homestyle curd.",
    preparationMethods: ["Dry-roasted whole-wheat rotis served with seasoned vegetable curry and fresh curd"],
    allergyInfo: "Contains wheat gluten (roti) and milk products (curd).",
    servingDescription: "Typical home serving: 2 to 3 whole-wheat rotis, 1 katori vegetable curry, and 1 small bowl of plain curd.",
    mealComponents: [
      { part: "Whole-Wheat Roti", provides: "Provides slow-burning complex carbohydrates and natural cereal fibre." },
      { part: "Vegetable Curry", provides: "Brings everyday vitamins, minerals, and protective plant compounds." },
      { part: "Curd (Dahi)", provides: "Provides protein, calcium-rich minerals, and gentle fermented digestion support." }
    ],
    pairingIdeas: "Add a spoon of cooked dal if extra midday protein keeps you feeling fuller longer.",
    singleFoodDisclaimer: "Every home vegetable curry brings different vitamins depending on the seasonal produce cooked.",
    verifiedImage: "./assets/images/food/roti-veg-curd.jpg",
    imageAlt: "Soft whole-wheat rotis served with cooked vegetable curries, fresh salad, and a white bowl of plain curd",
    illustrationKey: "roti_sabzi"
  },
  {
    id: "rice-rajma",
    name: "Rice with Rajma",
    mealSlots: ["Lunch"],
    category: "Protein-Rich Lentil Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "steamed white or brown rice, slow-simmered red kidney beans (rajma) in tomato-onion gravy",
    generalNutrition: "Classic beloved grain-and-bean pairing full of plant protein, natural fibre, and warm energy.",
    importantNutrients: ["Plant Protein", "Carbohydrates", "Fibre", "Minerals"],
    balancedDietRole: "Red kidney beans and rice complement one another naturally to form a fulfilling, high-fibre home lunch.",
    preparationMethods: ["Soaked and simmered rajma in tomato-ginger spice base served beside steamed rice"],
    allergyInfo: "Prepared cleanly without wheat, egg, nuts, or milk components.",
    servingDescription: "Typical home serving: 1 medium bowl steamed rice topped with 1 hearty katori rajma curry.",
    mealComponents: [
      { part: "Rajma (Kidney Beans)", provides: "Supplies rich plant protein, digestive fibre, iron, and everyday minerals." },
      { part: "Rice", provides: "Supplies soft carbohydrates that round out the bean protein profile." },
      { part: "Together", provides: "A hearty, nourishing combination ideal after busy mornings or physical exercise." }
    ],
    pairingIdeas: "Serve with crisp sliced onion, tomato kachumber, or cucumber slices for fresh crunch and vitamin C.",
    singleFoodDisclaimer: "Adding fresh raw salad alongside cooked beans helps add bright vitamins and crunch.",
    verifiedImage: "./assets/images/food/rice-rajma.jpg",
    imageAlt: "Fluffy steamed basmati rice beside slow-simmered red kidney bean rajma curry garnished with cilantro",
    illustrationKey: "rajma"
  },
  {
    id: "rice-chole",
    name: "Rice with Chole",
    mealSlots: ["Lunch"],
    category: "Protein-Rich Lentil Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "steamed rice, spiced chickpeas (kabuli chana) simmered with tomatoes, onions and ginger",
    generalNutrition: "Hearty chickpea curry paired with rice, delivering steady plant protein, fibre, and warming spices.",
    importantNutrients: ["Plant Protein", "Carbohydrates", "Fibre", "Minerals"],
    balancedDietRole: "Chickpeas bring sustained energy, filling dietary fibre, and plant protein that keeps midday hunger steady.",
    preparationMethods: ["Soaked kabuli chana pressure-cooked in a homestyle tomato-spice gravy over steamed rice"],
    allergyInfo: "Wheat-free, egg-free, nut-free, and milk-free as traditionally made.",
    servingDescription: "Typical home serving: 1 medium bowl steamed rice paired with 1 katori spiced chole and sliced onion.",
    mealComponents: [
      { part: "Chole (Chickpeas)", provides: "Deliver plant protein, generous fibre for digestion, and natural minerals." },
      { part: "Rice", provides: "Adds clean carbohydrates that make the meal gentle and well-rounded." },
      { part: "Together", provides: "A fulfilling plant-powered lunch providing protein, fibre, and everyday fuel." }
    ],
    pairingIdeas: "Squeeze fresh lemon juice and serve with chopped onion and cucumber salad.",
    singleFoodDisclaimer: "Actual spice oil and chickpea ratio vary across households; pair with greens later in the day.",
    verifiedImage: "./assets/images/food/rice-chole.jpg",
    imageAlt: "Golden spiced chickpea chole served over steamed rice with crisp sliced red onions",
    illustrationKey: "rajma"
  },
  {
    id: "veg-pulao-curd",
    name: "Vegetable Pulao with Curd",
    mealSlots: ["Lunch"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "eggetarian", "non_vegetarian"],
    allergens: ["dairy"],
    ingredientsText: "aromatic cooked rice with peas, beans, carrots and cauliflower, paired with cooling vegetable curd raita",
    generalNutrition: "Fragrant one-pot vegetable rice served beside soothing plain or vegetable curd raita.",
    importantNutrients: ["Carbohydrates", "Vitamins", "Fibre", "Protein", "Minerals"],
    balancedDietRole: "Simmering vegetables into spiced rice and adding curd creates an effortless all-in-one weekday lunch.",
    preparationMethods: ["Lightly tempered basmati rice cooked with mixed seasonal vegetables and fresh curd raita"],
    allergyInfo: "Contains milk products (curd). Check if optional roasted cashews were added if tree-nut allergic.",
    servingDescription: "Typical home serving: 1 medium plate vegetable pulao paired with 1 small katori fresh curd raita.",
    mealComponents: [
      { part: "Spiced Rice & Vegetables", provides: "Carbohydrates for steady energy along with mixed vitamins and dietary fibre from carrots, beans, and peas." },
      { part: "Curd / Raita", provides: "Adds gentle protein, calcium-rich minerals, and cooling balance." },
      { part: "Together", provides: "A vibrant, simple home plate balancing grains, vegetables, and cooling curd." }
    ],
    pairingIdeas: "Keep roasted spices mild and fold in grated cucumber or onion inside the raita.",
    singleFoodDisclaimer: "Higher proportion of cooked vegetables and curd shifts this meal comfortably toward balanced variety.",
    verifiedImage: "./assets/images/food/veg-pulao-curd.jpg",
    imageAlt: "Fragrant homemade vegetable pulao garnished with herbs alongside a cooling bowl of onion curd raita",
    illustrationKey: "rice_dal"
  },

  // ---------------- EVENING SNACKS (7) ----------------
  {
    id: "seasonal-fruits",
    name: "Seasonal Fruits",
    mealSlots: ["Evening Snack", "Breakfast"],
    category: "Fresh Plant Snack",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "freshly washed local seasonal fruits such as banana, guava, apple, papaya, orange, or berries",
    generalNutrition: "Fresh natural vitamins, protective dietary fibre, and refreshing hydration in an easy snack.",
    importantNutrients: ["Vitamins", "Fibre", "Water", "Carbohydrates"],
    balancedDietRole: "Refreshes afternoon energy naturally without heavy frying, supporting hydration and gentle digestion.",
    preparationMethods: ["Freshly washed and sliced seasonal fruits eaten whole"],
    allergyInfo: "Free from common grain, nut, egg, and milk allergens.",
    servingDescription: "Typical home serving: 1 medium bowl or 1 to 2 whole seasonal fruits.",
    mealComponents: [
      { part: "Fruit Flesh & Peel", provides: "Provides natural vitamins (especially vitamin C), minerals, and digestive fibre." },
      { part: "Natural Water Content", provides: "Gently contributes toward daily hydration and afternoon alertness." },
      { part: "Together", provides: "A refreshing, colorful everyday snack that lifts energy naturally." }
    ],
    pairingIdeas: "Pair with a small handful of soaked almonds or roasted chana when extra fullness helps.",
    singleFoodDisclaimer: "Choosing whole fruits over bottled juices preserves beneficial natural fibre.",
    verifiedImage: "./assets/images/food/seasonal-fruits.jpg",
    imageAlt: "Colorful bowls of freshly sliced seasonal fruits including banana, guava, grapes, papaya, and pomegranate",
    illustrationKey: "fruit_nuts"
  },
  {
    id: "roasted-chana",
    name: "Roasted Chana",
    mealSlots: ["Evening Snack"],
    category: "Crunchy Plant Protein",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "dry-roasted whole chickpeas (bhuna chana), plain or lightly spiced",
    generalNutrition: "Crisp pantry legume snack delivering crunchy plant protein and natural fibre without deep-frying.",
    importantNutrients: ["Plant Protein", "Fibre", "Minerals", "Carbohydrates"],
    balancedDietRole: "Replaces heavily fried packaged chips with simple pantry legumes rich in plant protein and digestive fibre.",
    preparationMethods: ["Dry-roasted chickpeas eaten plain with or without skins"],
    allergyInfo: "Free from wheat, milk, eggs, and tree nuts.",
    servingDescription: "Typical home serving: 1 cupped handful of dry-roasted chana.",
    mealComponents: [
      { part: "Roasted Chickpeas", provides: "Provide plant protein, digestive fibre, iron, and steady evening energy." },
      { part: "Chana Skin (Optional)", provides: "Adds extra gentle insoluble fibre for healthy digestion." },
      { part: "Together", provides: "A portable, shelf-stable, high-satiety traditional Indian evening snack." }
    ],
    pairingIdeas: "Drink a glass of plain water afterward so dietary fibre hydrates smoothly, or pair with seasonal fruit.",
    singleFoodDisclaimer: "One single snack handles afternoon energy gently while leaving room for balanced dinner.",
    verifiedImage: "./assets/images/food/roasted-chana.jpg",
    imageAlt: "Crisp golden dry-roasted chickpeas (bhuna chana)",
    illustrationKey: "chana"
  },
  {
    id: "groundnuts",
    name: "Groundnuts",
    mealSlots: ["Evening Snack"],
    category: "Crunchy Healthy Fats & Protein",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: ["peanuts"],
    ingredientsText: "roasted or boiled whole groundnuts (peanuts) in shell or shelled",
    generalNutrition: "Everyday Indian legumes carrying healthy unsaturated fats, plant protein, and minerals.",
    importantNutrients: ["Healthy Fats", "Protein", "Minerals", "Fibre"],
    balancedDietRole: "A satisfying traditional tea-time snack providing concentrated energy and healthy fats that keep cravings calm.",
    preparationMethods: ["Dry-roasted in pan/sand or gently boiled in salted water"],
    allergyInfo: "Contains peanuts (groundnuts) — strictly avoid if you have peanut allergy.",
    servingDescription: "Typical home serving: 1 modest handful of shelled roasted or boiled groundnuts.",
    mealComponents: [
      { part: "Healthy Oils & Fats", provides: "Support normal cellular functions and help absorb fat-soluble vitamins." },
      { part: "Peanut Protein & Minerals", provides: "Contribute plant protein, niacin/B-vitamins, and magnesium." },
      { part: "Together", provides: "A nutrient-dense, affordable home snack; portion thoughtfully for comfortable digestion." }
    ],
    pairingIdeas: "Enjoy alongside chopped onion and tomato chaat or a piece of fresh fruit.",
    singleFoodDisclaimer: "Roasted or boiled unbleached groundnuts keep preparation simpler than deep-fried salted mixes.",
    verifiedImage: "./assets/images/food/groundnuts.jpg",
    imageAlt: "Simple roasted whole groundnuts served in a dark bowl",
    illustrationKey: "fruit_nuts"
  },
  {
    id: "sprouts-chana",
    name: "Sprouts",
    mealSlots: ["Evening Snack", "Breakfast"],
    category: "Fresh Plant Protein Snack",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "sprouted green moong or chana beans lightly steamed or fresh, chopped cucumber, tomato, lemon juice",
    generalNutrition: "Living sprouted beans rich in plant protein, fibre, vitamins, and crisp fresh vegetables.",
    importantNutrients: ["Plant Protein", "Fibre", "Vitamins", "Minerals"],
    balancedDietRole: "Sprouting makes whole pulses gentler to digest while lifting freshness and vitamin content.",
    preparationMethods: ["Lightly steamed or washed fresh sprouts tossed with tomato, onion, coriander, and lemon"],
    allergyInfo: "Free from wheat, egg, nuts, and milk products.",
    servingDescription: "Typical home serving: 1 small bowl of mixed moong-chana sprouts chaat with fresh lemon.",
    mealComponents: [
      { part: "Sprouted Beans", provides: "Provide plant protein, digestive fibre, and helpful everyday minerals." },
      { part: "Tomato, Cucumber & Lemon", provides: "Supply fresh vitamin C, hydration, and light crisp contrast." },
      { part: "Together", provides: "A refreshing, wholesome evening bowl that feels light yet nourishing." }
    ],
    pairingIdeas: "Lightly steaming sprouts for 3–5 minutes makes them extra comfortable if raw pulses feel heavy.",
    singleFoodDisclaimer: "Wash and store fresh sprouts hygienically; vary with fruits on alternate days.",
    verifiedImage: "./assets/images/food/sprouts-chana.jpg",
    imageAlt: "Fresh sprouted green moong and bean salad tossed with corn, tomatoes, and cucumber",
    illustrationKey: "sprouts"
  },
  {
    id: "corn",
    name: "Corn",
    mealSlots: ["Evening Snack"],
    category: "Whole Grain Evening Snack",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "boiled or flame-roasted sweet corn cob or steamed corn kernels rubbed with lemon juice and spice",
    generalNutrition: "Warm whole-grain sweet corn supplying pleasant carbohydrate energy and natural kernel fibre.",
    importantNutrients: ["Carbohydrates", "Fibre", "Vitamins", "Minerals"],
    balancedDietRole: "A warm, comfort-first Indian street-style snack easily prepared clean at home without heavy butter.",
    preparationMethods: ["Steamed or boiled sweet corn cobs/kernels tossed with fresh lime juice and pinch of spice"],
    allergyInfo: "Naturally free from wheat, eggs, nuts, and milk (use lemon/spices rather than butter if milk-sensitive).",
    servingDescription: "Typical home serving: 1 warm corn cob or 1 small cup of steamed corn kernels.",
    mealComponents: [
      { part: "Whole Corn Kernels", provides: "Provide natural grain carbohydrates and outer hull fibre for digestion." },
      { part: "Lime Juice & Spices", provides: "Brighten taste with natural vitamin C without relying on heavy sauces." },
      { part: "Together", provides: "A light, cheerful evening snack keeping digestion smooth and energy warm." }
    ],
    pairingIdeas: "Toss steamed kernels with finely chopped onion, tomato, and coriander.",
    singleFoodDisclaimer: "Pair evening whole grains with a balanced protein-containing dinner a few hours later.",
    verifiedImage: "./assets/images/food/corn.jpg",
    imageAlt: "Freshly boiled golden sweet corn cobs",
    illustrationKey: "fruit_nuts"
  },
  {
    id: "veg-sandwich",
    name: "Homemade Vegetable Sandwich",
    mealSlots: ["Evening Snack", "Breakfast"],
    category: "Balanced Home Snack",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: ["gluten"],
    ingredientsText: "whole-wheat bread slices layered with fresh cucumber, tomato, onion, or mashed chickpea spread",
    generalNutrition: "Crisp fresh vegetables tucked inside bread slices for quick evening energy and hydration.",
    importantNutrients: ["Carbohydrates", "Vitamins", "Fibre"],
    balancedDietRole: "An accessible, fast home-made bite replacing heavy fried snacks with crisp hydrated vegetables and bread.",
    preparationMethods: ["Untoasted or lightly grilled home sandwich filled with sliced fresh vegetables and green chutney"],
    allergyInfo: "Contains wheat gluten in standard bread; check spreads if sensitive to milk, nuts, or sesame.",
    servingDescription: "Typical home serving: 1 whole-wheat sandwich generously packed with crisp vegetables.",
    mealComponents: [
      { part: "Whole-Wheat Bread", provides: "Delivers convenient evening carbohydrates and light grain fibre." },
      { part: "Fresh Sliced Vegetables", provides: "Cucumber, tomato, capsicum, and greens bring vitamins, hydration, and crunch." },
      { part: "Together", provides: "A satisfying homestyle snack ready in minutes." }
    ],
    pairingIdeas: "Add a thin spread of homemade mint-coriander chutney, hummus, or paneer slices if suitable.",
    singleFoodDisclaimer: "Choosing multi-grain or whole-wheat slices and extra vegetables boosts overall fibre noticeably.",
    verifiedImage: "./assets/images/food/veg-sandwich.jpg",
    imageAlt: "Homemade whole-grain vegetable sandwich layered thickly with ripe tomato, cucumber, and fresh greens",
    illustrationKey: "roti_sabzi"
  },
  {
    id: "curd-fruit",
    name: "Curd with Fruit",
    mealSlots: ["Evening Snack", "Breakfast"],
    category: "Probiotic & Fresh Snack",
    dietTypes: ["vegetarian", "eggetarian", "non_vegetarian"],
    allergens: ["dairy"],
    ingredientsText: "cool fresh homestyle plain curd (dahi) topped with sliced banana, papaya, apple, or pomegranate",
    generalNutrition: "Smooth fermented curd combined naturally with vitamin-rich fresh fruit sweetness.",
    importantNutrients: ["Protein", "Minerals", "Vitamins", "Fibre"],
    balancedDietRole: "Brings cool probiotic refreshment, protein, calcium-rich minerals, and fruity vitamins in one bowl.",
    preparationMethods: ["Chilled or room-temperature plain curd whisked gently and topped with freshly cut seasonal fruit"],
    allergyInfo: "Contains cow milk products (curd).",
    servingDescription: "Typical home serving: 1 small bowl plain curd topped with chopped seasonal fruit.",
    mealComponents: [
      { part: "Plain Curd (Dahi)", provides: "Supplies soothing fermented goodness, protein, and minerals like calcium." },
      { part: "Fresh Cut Fruit", provides: "Supplies everyday vitamins, natural hydration, and gentle fibre." },
      { part: "Together", provides: "A sweet, cooling homemade bowl without syrups or artificial additives." }
    ],
    pairingIdeas: "Sprinkle toasted flaxseeds, pumpkin seeds, or roasted cumin if preferred savoury.",
    singleFoodDisclaimer: "Using plain unflavoured home curd keeps natural nutrients clear without added syrups.",
    verifiedImage: null,
    imageAlt: "Placeholder card for homemade curd topped with fresh seasonal fruit slices",
    illustrationKey: "curd"
  },

  // ---------------- DINNER (6) ----------------
  {
    id: "chapati-dal-veg",
    name: "Chapati with Dal and Vegetable Curry",
    mealSlots: ["Dinner", "Lunch"],
    category: "Traditional Balanced Plate",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: ["gluten"],
    ingredientsText: "soft whole-wheat chapatis, warm yellow or masoor dal, lightly spiced seasonal vegetable curry",
    generalNutrition: "Classic Indian dinner balancing whole-wheat fibre, warm lentil protein, and tender vegetables.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Fibre", "Vitamins", "Minerals"],
    balancedDietRole: "Combines whole grains, warm lentils, and seasonal vegetables in calming, comfortable evening proportions.",
    preparationMethods: ["Soft dry-cooked wheat chapatis served hot with simmered dal and vegetable curry"],
    allergyInfo: "Contains wheat gluten in chapati.",
    servingDescription: "Typical home serving: 2 soft chapatis, 1 katori warm dal, and 1 serving cooked vegetable curry.",
    mealComponents: [
      { part: "Chapati", provides: "Provides complex whole-grain carbohydrates and filling cereal fibre." },
      { part: "Dal", provides: "Delivers comforting plant protein and essential dietary minerals." },
      { part: "Vegetable Curry", provides: "Adds protective vitamins and softens the overall evening plate." }
    ],
    pairingIdeas: "Keep spices light in the evening and finish with a short gentle walk after dinner if comfortable.",
    singleFoodDisclaimer: "Variation across spinach, gourd, cauliflower, and mixed beans adds broader nutrition weekly.",
    verifiedImage: "./assets/images/food/chapati-dal-veg.jpg",
    imageAlt: "Fresh whole-wheat Indian chapatis served beside warm yellow dal",
    illustrationKey: "roti_sabzi"
  },
  {
    id: "rice-sambar-veg",
    name: "Rice with Sambar and Vegetables",
    mealSlots: ["Dinner", "Lunch"],
    category: "Traditional Balanced Plate",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "steamed rice, warm lentil vegetable sambar, stir-fried vegetable poriyal or kootu",
    generalNutrition: "Wholesome South Indian home dinner blending soft rice, lentil stew, and tender cooked greens or roots.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Fibre", "Vitamins", "Minerals"],
    balancedDietRole: "Easy to digest in the evening while combining lentils, rice, and an explicit separate vegetable side.",
    preparationMethods: ["Steamed rice served with warm vegetable sambar and lightly sauteed dry vegetable side"],
    allergyInfo: "Free from wheat, egg, nuts, and milk products.",
    servingDescription: "Typical home serving: 1 medium bowl rice, 1 katori sambar, and 1 small bowl vegetable poriyal.",
    mealComponents: [
      { part: "Steamed Rice", provides: "Offers smooth, gentle evening carbohydrate fuel." },
      { part: "Sambar", provides: "Brings toor dal protein plus vegetables cooked softly in fragrant spices." },
      { part: "Cooked Vegetable Side", provides: "Adds extra vitamins, crisp fibre, and leafy or gourd minerals." }
    ],
    pairingIdeas: "Swap white rice occasionally with hand-pounded or parboiled rice for extra grain variety.",
    singleFoodDisclaimer: "A separate vegetable poriyal boosts dinner fibre and vitamin richness considerably.",
    verifiedImage: "./assets/images/food/rice-sambar-veg.jpg",
    imageAlt: "Traditional South Indian plated meal featuring steamed rice, warm sambar, and vegetable poriyal sides",
    illustrationKey: "rice_dal"
  },
  {
    id: "veg-khichdi",
    name: "Vegetable Khichdi",
    mealSlots: ["Dinner", "Lunch"],
    category: "One-Pot Comfort Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "simmered rice and split yellow moong dal cooked soft with carrots, peas, beans and mild cumin-turmeric",
    generalNutrition: "Soft, warm, easily digested blend of rice, protein-rich moong lentils, and tender mixed vegetables.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Fibre", "Vitamins"],
    balancedDietRole: "Ideal comforting dinner after demanding days, delivering rice and moong dal nourishment gently.",
    preparationMethods: ["One-pot pressure cooked moong dal and rice with chopped vegetables and light tempering"],
    allergyInfo: "Wheat-free and egg-free; keep tempering in vegetable oil if avoiding ghee or milk fat.",
    servingDescription: "Typical home serving: 1 warm bowl of soft vegetable khichdi.",
    mealComponents: [
      { part: "Moong Dal & Rice", provides: "Team together for complete warm plant protein and gentle evening carbohydrates." },
      { part: "Carrots, Peas & Beans", provides: "Melt softly into the pot, adding fibre, colour, and helpful vitamins." },
      { part: "Together", provides: "An ultra-gentle, complete evening plate supporting comfortable recovery and rest." }
    ],
    pairingIdeas: "Pair with crisp roasted papad or a cool spoon of curd if milk products are part of your routine.",
    singleFoodDisclaimer: "Increasing the dal and vegetable share turns simple khichdi into an even richer meal.",
    verifiedImage: "./assets/images/food/veg-khichdi.jpg",
    imageAlt: "Warm bowl of golden moong dal vegetable khichdi served cleanly on a traditional thali plate",
    illustrationKey: "rice_dal"
  },
  {
    id: "roti-paneer",
    name: "Roti with Paneer Curry",
    mealSlots: ["Dinner", "Lunch"],
    category: "Protein-Rich Home Meal",
    dietTypes: ["vegetarian", "eggetarian", "non_vegetarian"],
    allergens: ["gluten", "dairy"],
    ingredientsText: "whole-wheat rotis, fresh cottage cheese paneer cubes simmered in tomato-onion or spinach palak curry",
    generalNutrition: "Warm whole-wheat flatbread with paneer cottage cheese providing strong vegetarian protein and calcium.",
    importantNutrients: ["Protein", "Carbohydrates", "Minerals", "Healthy Fats"],
    balancedDietRole: "Delivers concentrated vegetarian protein and bone-supporting minerals paired with steady whole-grain energy.",
    preparationMethods: ["Fresh homestyle paneer simmered in a tomato or spinach gravy alongside soft wheat rotis"],
    allergyInfo: "Contains cow milk products (paneer) and wheat gluten (roti).",
    servingDescription: "Typical home serving: 2 soft rotis with 1 modest bowl of homestyle paneer curry.",
    mealComponents: [
      { part: "Paneer Curry", provides: "Supplies rich dietary protein, calcium minerals, and healthy fats (plus spinach vitamins if palak-based)." },
      { part: "Whole-Wheat Roti", provides: "Adds steady complex carbohydrates and natural cereal fibre." },
      { part: "Together", provides: "A fulfilling, muscle-supporting evening meal when cooked lightly at home." }
    ],
    pairingIdeas: "Homestyle palak paneer or mattar paneer keeps the gravy lighter and boosts greens intake.",
    singleFoodDisclaimer: "Moderate oil and cream in home paneer curries keeps the meal balanced and comfortable before sleep.",
    verifiedImage: "./assets/images/food/roti-paneer.jpg",
    imageAlt: "Fresh flatbread plated on banana leaf alongside rich tomato paneer curry",
    illustrationKey: "paneer"
  },
  {
    id: "dosa-sambar",
    name: "Dosa with Sambar",
    mealSlots: ["Dinner", "Breakfast"],
    category: "Balanced Home Meal",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "crisp fermented rice-urad batter dosa served hot with warm lentil and vegetable sambar",
    generalNutrition: "Light evening dosa softened by protein-and-vegetable lentil sambar.",
    importantNutrients: ["Carbohydrates", "Plant Protein", "Fibre", "Vitamins"],
    balancedDietRole: "A clean, lighter evening favorite uniting crisp fermented grains with vegetable-rich lentil broth.",
    preparationMethods: ["Crisp pan dosa served alongside hot vegetable and lentil sambar"],
    allergyInfo: "Free from wheat, eggs, nuts, and milk components.",
    servingDescription: "Typical home serving: 1 to 2 medium dosas paired with 1 full bowl of vegetable sambar.",
    mealComponents: [
      { part: "Dosa", provides: "Delivers gentle carbohydrates and light fermented pulse goodness." },
      { part: "Sambar", provides: "Delivers toor dal protein, vegetable vitamins, and digestive fibre." },
      { part: "Together", provides: "Warm, balanced, and lighter on the stomach than heavy rich gravies." }
    ],
    pairingIdeas: "Enjoy plenty of chunky vegetables from the bottom of the sambar bowl alongside your dosa.",
    singleFoodDisclaimer: "Dipping generously into vegetable-filled sambar increases your evening vitamin and protein share.",
    verifiedImage: "./assets/images/food/dosa-sambar.jpg",
    imageAlt: "Crisp golden dosa served with bowls of hot vegetable sambar and chutney",
    illustrationKey: "dosa"
  },
  {
    id: "rice-beans-protein",
    name: "Rice with Beans or Protein-Rich Foods",
    mealSlots: ["Dinner", "Lunch"],
    category: "Protein-Rich Balanced Plate",
    dietTypes: ["vegetarian", "vegan", "eggetarian", "non_vegetarian"],
    allergens: [],
    ingredientsText: "steamed rice paired with black beans, lobia, kidney beans, soy chunks, or other preferred household proteins",
    generalNutrition: "Staple grain plate paired intentionally with hearty beans or your family's preferred protein dish.",
    importantNutrients: ["Protein", "Carbohydrates", "Fibre", "Minerals"],
    balancedDietRole: "Demonstrates the golden rule of balanced plates: combine familiar rice with a meaningful protein food and veg.",
    preparationMethods: ["Steamed rice accompanied by spiced stewed beans (lobia, rajma, black beans) or preferred protein curry"],
    allergyInfo: "Bean version is free from wheat, eggs, nuts, and milk; adapt protein side to your household preferences.",
    servingDescription: "Typical home serving: 1 medium bowl rice beside 1 hearty serving of beans or protein food plus greens.",
    mealComponents: [
      { part: "Rice", provides: "Supplies reliable everyday carbohydrates that fuel body recovery." },
      { part: "Beans or Protein Food", provides: "Supplies essential protein, digestive fibre, and steady minerals like iron and zinc." },
      { part: "Together", provides: "Turns a simple bowl into a complete, restorative evening meal." }
    ],
    pairingIdeas: "Works equally well with black-eyed peas (lobia), rajma, chana, boiled eggs, paneer, or fish curry.",
    singleFoodDisclaimer: "Whatever protein family your kitchen cooks — plant beans, eggs, paneer, or fish — adding vegetables completes the meal.",
    verifiedImage: "./assets/images/food/rice-beans-protein.jpg",
    imageAlt: "Clean plate of cooked rice paired with stewed beans and nourishing protein accompaniments",
    illustrationKey: "rajma"
  }
]);

/**
 * Flexible everyday schedule example — explicitly optional and non-compulsory.
 */
export const SAMPLE_DAILY_ROUTINE = Object.freeze({
  badge: "Optional Everyday Example",
  title: "Simple Daily Meal Example",
  subtitle: "A gentle example showing how everyday home meals and water naturally fit across a day.",
  nonCompulsoryNotice:
    "This schedule is only an optional example, not a strict rule. Always follow your genuine hunger, personal taste, cultural kitchen, budget, and daily schedule.",
  slots: [
    {
      timeOfDay: "Morning",
      exampleMeal: "Idli with sambar, vegetable upma, or poha",
      whyHelpful: "Provides comfortable morning carbohydrates plus vegetables or lentils to start the day smoothly."
    },
    {
      timeOfDay: "Mid-morning",
      exampleMeal: "A glass of water and a seasonal fruit",
      whyHelpful: "Refreshes hydration and adds natural vitamins and gentle fibre between meals."
    },
    {
      timeOfDay: "Lunch",
      exampleMeal: "Rice with dal and vegetables, or roti with curry and curd",
      whyHelpful: "Combines staple grains, comforting protein, minerals, and cooked seasonal vegetables."
    },
    {
      timeOfDay: "Evening",
      exampleMeal: "Roasted chana, boiled corn, sprouts, or a handful of groundnuts",
      whyHelpful: "Offers satisfying home-pantry crunch, fibre, and steady energy before evening movement."
    },
    {
      timeOfDay: "Dinner",
      exampleMeal: "Chapati with dal and vegetable curry, khichdi, or dosa with sambar",
      whyHelpful: "Wraps up the day with warm, comforting, and varied homestyle food combinations."
    }
  ]
});

export const EAT_MORE_OFTEN_GROUPS = Object.freeze([
  {
    title: "Colourful Vegetables & Greens",
    examples: "Spinach, bottle gourd, okra, beans, carrots, broccoli, tomatoes, bell peppers",
    why: "Adds dietary fibre, helpful vitamins, minerals, and natural water volume to everyday plates."
  },
  {
    title: "Home Plant & Everyday Proteins",
    examples: "Toor dal, moong, rajma, chole, paneer, curd, eggs, fish, soy foods",
    why: "Supports healthy muscles, body repair, and steady fullness after walks or exercise."
  },
  {
    title: "Whole Grains & Simple Nuts",
    examples: "Whole-wheat chapati, oats, brown rice, roasted chana, groundnuts, walnuts, flaxseeds",
    why: "Sustains natural energy while helping the body absorb fat-soluble vitamins."
  }
]);

export const FOODS_TO_LIMIT_GUIDANCE = Object.freeze([
  {
    category: "Ultra-processed packaged snacks",
    note: "Can feel less satisfying relative to portion size — consider roasted chana, corn, fruit, or sprouts most days."
  },
  {
    category: "Sugar-sweetened drinks & sodas",
    note: "Plain drinking water, homemade lemon water, or light buttermilk keep hydration fresher."
  },
  {
    category: "Heavily deep-fried street snacks",
    note: "Fine as an occasional treat; lighter pan-cooked dosa, idli, or dry-roasted snacks tend to feel better daily."
  }
]);

export const NUTRITION_WORKOUT_TIPS = Object.freeze([
  "Drink steady glasses of plain water across your morning and exercise routines rather than all at once.",
  "Eat comfortably without restrictive crash rules — sustainable strength and movement come from calm consistency.",
  "Combining a staple grain, a protein food, and a cooked or fresh vegetable gently improves meal quality without rigid tracking numbers."
]);
