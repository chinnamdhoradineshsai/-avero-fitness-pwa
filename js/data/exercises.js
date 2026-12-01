/**
 * AVERO — Local Exercise Library
 * By RaynTech
 *
 * Stored locally so core exercise guidance works offline.
 * Never includes weight-loss claims, BMI formulas, or medical prescriptions.
 */

export const EXERCISE_LIBRARY = Object.freeze([
  // ==================== CHEST AND TRICEPS ====================
  {
    id: "incline-pushup",
    name: "Incline Push-Up",
    category: "Chest and Triceps",
    targetMuscleGroup: "Chest, Front Shoulders, Triceps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Place hands slightly wider than shoulder-width on a sturdy elevated surface.",
      "Keep your body in a straight line from head to heels.",
      "Lower your chest toward the surface with elbows angled about 45 degrees.",
      "Press back up smoothly without locking your elbows."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 60,
    safetyGuidance: "Keep your core braced and avoid letting your lower back sag.",
    easierAlternative: "Wall Push-Up — stand facing a wall and press from an upright angle.",
    replacementIds: ["standard-pushup", "triceps-bench-dip"]
  },
  {
    id: "standard-pushup",
    name: "Standard Push-Up",
    category: "Chest and Triceps",
    targetMuscleGroup: "Chest, Triceps, Core",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Start in a high plank with hands under shoulders and feet hip-width apart.",
      "Lower your chest under control until upper arms are parallel to the floor.",
      "Press evenly through your palms to return to the start position."
    ],
    sets: 3,
    reps: "8–15",
    restSeconds: 60,
    safetyGuidance: "Stop if you feel wrist or shoulder pinching; elevate your hands to reduce load.",
    easierAlternative: "Incline Push-Up or Knee Push-Up.",
    replacementIds: ["incline-pushup", "close-grip-pushup"]
  },
  {
    id: "close-grip-pushup",
    name: "Close-Grip Push-Up",
    category: "Chest and Triceps",
    targetMuscleGroup: "Triceps, Inner Chest",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Place hands directly under your shoulders, slightly narrower than a standard push-up.",
      "Keep elbows tucked close to your ribs as you lower.",
      "Press up smoothly while keeping your torso rigid."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 75,
    safetyGuidance: "Keep shoulders away from your ears throughout the movement.",
    easierAlternative: "Incline Close-Grip Push-Up on a bench or counter.",
    replacementIds: ["standard-pushup", "triceps-bench-dip"]
  },
  {
    id: "triceps-bench-dip",
    name: "Chair / Bench Triceps Dip",
    category: "Chest and Triceps",
    targetMuscleGroup: "Triceps, Front Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Sit on the edge of a stable chair or bench with hands gripping beside your hips.",
      "Slide forward slightly with knees bent and feet flat on the floor.",
      "Lower slowly by bending your elbows to about 90 degrees, then press back up."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 60,
    safetyGuidance: "Avoid dropping too deep if you feel front-shoulder discomfort.",
    easierAlternative: "Partial-range dip with feet closer to the chair.",
    replacementIds: ["incline-pushup", "db-triceps-extension"]
  },
  {
    id: "db-floor-press",
    name: "Dumbbell Floor Press",
    category: "Chest and Triceps",
    targetMuscleGroup: "Chest, Triceps",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells", "Mat"],
    difficulty: "Beginner",
    instructions: [
      "Lie on a mat with knees bent and feet flat, holding dumbbells over your chest.",
      "Lower your upper arms until triceps lightly touch the floor.",
      "Pause briefly, then press the dumbbells back up smoothly."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    safetyGuidance: "Use a weight you can control to the floor without dropping your elbows.",
    easierAlternative: "Single-arm or lighter-weight floor press.",
    replacementIds: ["standard-pushup", "band-chest-press"]
  },
  {
    id: "band-chest-press",
    name: "Resistance Band Chest Press",
    category: "Chest and Triceps",
    targetMuscleGroup: "Chest, Triceps",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Resistance Bands"],
    difficulty: "Beginner",
    instructions: [
      "Loop a resistance band behind your upper back and hold one handle in each hand.",
      "Press forward until your arms are nearly extended at chest height.",
      "Return slowly with control."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    safetyGuidance: "Check that the band is anchored securely behind your shoulders.",
    easierAlternative: "Step closer to reduce band tension or use a lighter band.",
    replacementIds: ["incline-pushup", "db-floor-press"]
  },
  {
    id: "db-triceps-extension",
    name: "Seated Dumbbell Overhead Extension",
    category: "Chest and Triceps",
    targetMuscleGroup: "Triceps",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Sit tall holding one dumbbell with both hands overhead.",
      "Keep elbows pointing forward as you lower the weight behind your head.",
      "Extend smoothly back to the top."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    safetyGuidance: "Avoid flaring your ribs; use a light, manageable weight.",
    easierAlternative: "Resistance band triceps pushdown.",
    replacementIds: ["triceps-bench-dip", "cable-triceps-pushdown"]
  },
  {
    id: "cable-chest-fly",
    name: "Seated Machine / Cable Chest Press",
    category: "Chest and Triceps",
    targetMuscleGroup: "Chest, Triceps",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Adjust the seat so handles align with mid-chest.",
      "Press the handles forward smoothly without shrugging your shoulders.",
      "Control the return back to the starting position."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    safetyGuidance: "Select a light pin weight to warm up before increasing resistance.",
    easierAlternative: "Incline Push-Up.",
    replacementIds: ["db-floor-press", "standard-pushup"]
  },
  {
    id: "cable-triceps-pushdown",
    name: "Cable Triceps Pushdown",
    category: "Chest and Triceps",
    targetMuscleGroup: "Triceps",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Stand facing a cable stack with elbows tucked beside your ribs.",
      "Press the bar or rope downward until arms are straight.",
      "Return slowly to 90 degrees at the elbow."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    safetyGuidance: "Keep your torso upright and avoid swinging momentum.",
    easierAlternative: "Chair / Bench Triceps Dip.",
    replacementIds: ["triceps-bench-dip", "db-triceps-extension"]
  },

  // ==================== BACK AND BICEPS ====================
  {
    id: "prone-ytw",
    name: "Prone Y-T-W Raises",
    category: "Back and Biceps",
    targetMuscleGroup: "Upper Back, Rear Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Lie face down on the floor or a mat with forehead resting lightly.",
      "Lift arms gently into a Y, then a T, then a W shape, squeezing shoulder blades.",
      "Lower slowly between each letter."
    ],
    sets: 3,
    reps: "8 each",
    restSeconds: 60,
    safetyGuidance: "Keep your neck neutral and avoid over-arching your lower back.",
    easierAlternative: "Perform standing hinged slightly forward.",
    replacementIds: ["reverse-snow-angel", "band-row"]
  },
  {
    id: "reverse-snow-angel",
    name: "Reverse Snow Angel",
    category: "Back and Biceps",
    targetMuscleGroup: "Upper Back, Lats, Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Lie face down with arms extended overhead, palms facing the floor.",
      "Sweep your arms in a wide arc down toward your hips while squeezing upper back.",
      "Return smoothly overhead."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    safetyGuidance: "Move slowly and keep shoulders relaxed away from your ears.",
    easierAlternative: "Reduce range of motion to shoulder height.",
    replacementIds: ["prone-ytw", "doorframe-row"]
  },
  {
    id: "doorframe-row",
    name: "Bodyweight Table / Towel Row",
    category: "Back and Biceps",
    targetMuscleGroup: "Mid-Back, Biceps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Use a sturdy table edge (or secure upright support) and lean back with straight arms.",
      "Pull your chest toward your hands while squeezing your shoulder blades.",
      "Lower back down under control."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 75,
    safetyGuidance: "Ensure the support is completely stable before leaning your weight.",
    easierAlternative: "Stand more upright to reduce body angle.",
    replacementIds: ["prone-ytw", "band-row"]
  },
  {
    id: "band-row",
    name: "Seated Resistance Band Row",
    category: "Back and Biceps",
    targetMuscleGroup: "Mid-Back, Lats, Biceps",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Resistance Bands"],
    difficulty: "Beginner",
    instructions: [
      "Sit with legs extended and loop the band securely around your feet.",
      "Pull handles toward your lower ribs while keeping your spine tall.",
      "Return slowly with control."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    safetyGuidance: "Keep feet flexed so the band cannot slip.",
    easierAlternative: "Use a lighter band or shorter range.",
    replacementIds: ["db-bent-row", "prone-ytw"]
  },
  {
    id: "db-bent-row",
    name: "Dumbbell Bent-Over Row",
    category: "Back and Biceps",
    targetMuscleGroup: "Lats, Upper Back, Biceps",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Hinge at the hips with a flat back, holding dumbbells at arm's length.",
      "Pull the dumbbells toward your hips, leading with your elbows.",
      "Lower smoothly without rounding your spine."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    safetyGuidance: "Keep your core braced and stop if you feel lower-back strain.",
    easierAlternative: "Supported single-arm row with one hand on a chair.",
    replacementIds: ["band-row", "db-bicep-curl"]
  },
  {
    id: "db-bicep-curl",
    name: "Dumbbell Bicep Curl",
    category: "Back and Biceps",
    targetMuscleGroup: "Biceps, Forearms",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Stand tall with dumbbells at your sides, palms facing forward.",
      "Curl the weights toward your shoulders while keeping elbows still.",
      "Lower slowly over 2 seconds."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    safetyGuidance: "Avoid swinging your torso to lift the weights.",
    easierAlternative: "Alternate one arm at a time with lighter dumbbells.",
    replacementIds: ["band-bicep-curl", "lat-pulldown"]
  },
  {
    id: "band-bicep-curl",
    name: "Resistance Band Bicep Curl",
    category: "Back and Biceps",
    targetMuscleGroup: "Biceps",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Resistance Bands"],
    difficulty: "Beginner",
    instructions: [
      "Stand on the center of the band with feet hip-width apart.",
      "Curl handles upward toward your shoulders, keeping elbows tucked.",
      "Lower slowly."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    safetyGuidance: "Keep wrists neutral and avoid locking elbows at the bottom.",
    easierAlternative: "Stand with one foot on the band for less tension.",
    replacementIds: ["db-bicep-curl", "prone-ytw"]
  },
  {
    id: "pull-up-assisted",
    name: "Pull-Up / Dead Hang",
    category: "Back and Biceps",
    targetMuscleGroup: "Lats, Upper Back, Grip",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Pull-up Bar"],
    difficulty: "Experienced",
    instructions: [
      "Grip the bar slightly wider than shoulder-width.",
      "Draw shoulder blades down and pull your chest toward the bar.",
      "Lower with full control."
    ],
    sets: 3,
    reps: "4–8",
    restSeconds: 90,
    safetyGuidance: "Substitute with 20–30 second dead hangs if full pull-ups feel too intense.",
    easierAlternative: "Scapular pull-ups or dead hangs.",
    replacementIds: ["db-bent-row", "lat-pulldown"]
  },
  {
    id: "lat-pulldown",
    name: "Cable Lat Pulldown",
    category: "Back and Biceps",
    targetMuscleGroup: "Lats, Upper Back, Biceps",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Grip the pulldown bar wider than shoulder-width and secure your knees under the pad.",
      "Pull the bar toward your upper chest while squeezing shoulder blades down.",
      "Return smoothly to full arm extension."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    safetyGuidance: "Avoid pulling the bar behind your neck.",
    easierAlternative: "Resistance Band Row.",
    replacementIds: ["band-row", "db-bent-row"]
  },

  // ==================== WALKING AND RECOVERY ====================
  {
    id: "brisk-walk",
    name: "Steady Conversational Walk",
    category: "Walking and Recovery",
    targetMuscleGroup: "Cardiovascular, Lower Body",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Walk at a comfortable, steady pace where you can speak in full sentences.",
      "Keep your posture tall and swing arms naturally.",
      "Slow down for the final 2 minutes to cool down."
    ],
    sets: 1,
    reps: "10–20 min",
    restSeconds: 30,
    safetyGuidance: "Wear supportive footwear and stay hydrated.",
    easierAlternative: "Walk indoors or break into two shorter 5–10 minute walks.",
    replacementIds: ["thoracic-rotation", "hip-90-90"]
  },
  {
    id: "cat-cow-mobility",
    name: "Cat-Cow Spinal Mobility",
    category: "Walking and Recovery",
    targetMuscleGroup: "Spine, Core, Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Start on hands and knees with wrists under shoulders and knees under hips.",
      "Inhale as you gently arch your back and lift your chest.",
      "Exhale as you round your spine slowly toward the ceiling."
    ],
    sets: 2,
    reps: "8–10 slow",
    restSeconds: 30,
    safetyGuidance: "Move only within a pain-free range; place a folded towel under knees if needed.",
    easierAlternative: "Seated Cat-Cow on a chair.",
    replacementIds: ["thoracic-rotation", "hip-90-90"]
  },
  {
    id: "thoracic-rotation",
    name: "Open-Book Thoracic Rotation",
    category: "Walking and Recovery",
    targetMuscleGroup: "Upper Back, Chest Mobility",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Lie on your side with knees bent at 90 degrees and arms extended in front of you.",
      "Slowly open your top arm across your body toward the floor behind you.",
      "Follow your hand with your eyes, breathe out, and return."
    ],
    sets: 2,
    reps: "6 per side",
    restSeconds: 30,
    safetyGuidance: "Keep your knees stacked together so the rotation comes from your upper back.",
    easierAlternative: "Seated torso twists with hands across chest.",
    replacementIds: ["cat-cow-mobility", "hip-90-90"]
  },
  {
    id: "hip-90-90",
    name: "90/90 Hip Switches",
    category: "Walking and Recovery",
    targetMuscleGroup: "Hips, Glutes Mobility",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Sit on the floor with both knees bent at 90 degrees, one leg in front and one to the side.",
      "Support yourself with hands behind you if needed.",
      "Slowly rotate both knees to face the opposite direction."
    ],
    sets: 2,
    reps: "6–8 switches",
    restSeconds: 30,
    safetyGuidance: "Keep movements slow and never force a tight hip into pain.",
    easierAlternative: "Supine windshield-wiper knee rocks.",
    replacementIds: ["cat-cow-mobility", "brisk-walk"]
  },

  // ==================== LEGS ====================
  {
    id: "bodyweight-squat",
    name: "Bodyweight Squat",
    category: "Legs",
    targetMuscleGroup: "Quads, Glutes",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand with feet shoulder-width apart and toes turned out slightly.",
      "Sit your hips back and down as if lowering onto a chair.",
      "Press through your whole foot to stand back up."
    ],
    sets: 3,
    reps: "10–15",
    restSeconds: 60,
    safetyGuidance: "Keep knees tracking in line with toes; squat only as deep as comfortable.",
    easierAlternative: "Box / Chair Squat — tap a chair lightly before standing.",
    replacementIds: ["reverse-lunge", "glute-bridge"]
  },
  {
    id: "glute-bridge",
    name: "Glute Bridge",
    category: "Legs",
    targetMuscleGroup: "Glutes, Hamstrings",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Lie on your back with knees bent and feet flat, hip-width apart.",
      "Press through your heels to lift your hips until thighs align with your torso.",
      "Pause for 1 second at the top and lower slowly."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    safetyGuidance: "Avoid over-arching your lower back at the top.",
    easierAlternative: "Smaller hip lift focusing on glute engagement.",
    replacementIds: ["bodyweight-squat", "calf-raise"]
  },
  {
    id: "reverse-lunge",
    name: "Reverse Lunge",
    category: "Legs",
    targetMuscleGroup: "Quads, Glutes, Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Stand tall and step one foot backward.",
      "Lower both knees toward 90 degrees with torso upright.",
      "Push through your front foot to return to standing."
    ],
    sets: 3,
    reps: "8–10 per leg",
    restSeconds: 75,
    safetyGuidance: "Hold onto a wall or chair lightly for balance if needed.",
    easierAlternative: "Split squat with a shallow range of motion.",
    replacementIds: ["bodyweight-squat", "goblet-squat"]
  },
  {
    id: "calf-raise",
    name: "Standing Calf Raise",
    category: "Legs",
    targetMuscleGroup: "Calves, Ankles",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand near a wall for light balance with feet hip-width apart.",
      "Rise smoothly onto the balls of your feet.",
      "Lower your heels slowly to the floor."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 45,
    safetyGuidance: "Control the lowering phase to protect your Achilles tendon.",
    easierAlternative: "Seated calf raises.",
    replacementIds: ["glute-bridge", "bodyweight-squat"]
  },
  {
    id: "goblet-squat",
    name: "Dumbbell Goblet Squat",
    category: "Legs",
    targetMuscleGroup: "Quads, Glutes, Core",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Hold one dumbbell vertically against your chest with both hands.",
      "Squat down with elbows inside your knees and chest upright.",
      "Drive through your feet to stand."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    safetyGuidance: "Keep your heels planted on the floor throughout.",
    easierAlternative: "Bodyweight Squat.",
    replacementIds: ["bodyweight-squat", "db-rdl"]
  },
  {
    id: "db-rdl",
    name: "Dumbbell Romanian Deadlift",
    category: "Legs",
    targetMuscleGroup: "Hamstrings, Glutes",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Hold dumbbells in front of your thighs with knees softly bent.",
      "Push your hips straight back while keeping your spine flat.",
      "Stop when you feel a gentle stretch in your hamstrings, then stand tall."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    safetyGuidance: "Keep the weights close to your legs and stop if your lower back rounds.",
    easierAlternative: "Glute Bridge.",
    replacementIds: ["glute-bridge", "leg-press-machine"]
  },
  {
    id: "leg-press-machine",
    name: "Seated Leg Press",
    category: "Legs",
    targetMuscleGroup: "Quads, Glutes",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Place feet shoulder-width apart on the footplate.",
      "Lower the sled slowly until knees are near 90 degrees without lifting hips.",
      "Press back smoothly without locking knees."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 90,
    safetyGuidance: "Keep your lower back pressed against the pad at all times.",
    easierAlternative: "Bodyweight Squat.",
    replacementIds: ["bodyweight-squat", "goblet-squat"]
  },

  // ==================== SHOULDERS AND CORE ====================
  {
    id: "pike-shoulder-tap",
    name: "Plank Shoulder Tap",
    category: "Shoulders and Core",
    targetMuscleGroup: "Core, Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Start in a high plank (or elevated plank on a bench) with feet wide.",
      "Tap one hand to the opposite shoulder without letting your hips sway.",
      "Alternate sides slowly."
    ],
    sets: 3,
    reps: "8 per side",
    restSeconds: 60,
    safetyGuidance: "Widen your feet or elevate your hands if your hips rotate.",
    easierAlternative: "Elevated plank hold on a counter or bench.",
    replacementIds: ["dead-bug", "forearm-plank"]
  },
  {
    id: "dead-bug",
    name: "Dead Bug",
    category: "Shoulders and Core",
    targetMuscleGroup: "Deep Core",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Lie on your back with arms reaching up and knees bent at 90 degrees.",
      "Slowly lower one arm overhead and extend the opposite leg toward the floor.",
      "Return to center and switch sides while keeping your lower back gently pressed down."
    ],
    sets: 3,
    reps: "8 per side",
    restSeconds: 60,
    safetyGuidance: "Only lower your leg as far as your lower back stays comfortable.",
    easierAlternative: "Move only legs while keeping arms still.",
    replacementIds: ["forearm-plank", "pike-shoulder-tap"]
  },
  {
    id: "forearm-plank",
    name: "Forearm Plank",
    category: "Shoulders and Core",
    targetMuscleGroup: "Core, Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Support yourself on forearms and toes (or knees) with elbows under shoulders.",
      "Keep a straight line from head to heels and breathe steadily.",
      "Hold with controlled tension."
    ],
    sets: 3,
    reps: "20–40 sec",
    restSeconds: 60,
    safetyGuidance: "Stop if your lower back sags; drop to knees for an easier variation.",
    easierAlternative: "Incline forearm plank on a bench.",
    replacementIds: ["dead-bug", "pike-shoulder-tap"]
  },
  {
    id: "db-shoulder-press",
    name: "Seated Dumbbell Overhead Press",
    category: "Shoulders and Core",
    targetMuscleGroup: "Shoulders, Triceps",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Sit tall holding dumbbells at shoulder height with palms facing forward.",
      "Press smoothly overhead without shrugging.",
      "Lower back to shoulder height with control."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 75,
    safetyGuidance: "Stop if you feel shoulder pinching; keep ribs down.",
    easierAlternative: "Resistance Band Shoulder Press.",
    replacementIds: ["band-lateral-raise", "pike-shoulder-tap"]
  },
  {
    id: "band-lateral-raise",
    name: "Resistance Band Lateral Raise",
    category: "Shoulders and Core",
    targetMuscleGroup: "Side Shoulders",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Resistance Bands"],
    difficulty: "Beginner",
    instructions: [
      "Stand on the band and hold handles at your sides.",
      "Raise arms out to the sides until parallel to the floor.",
      "Lower slowly."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    safetyGuidance: "Keep a slight bend in your elbows and avoid shrugging.",
    easierAlternative: "Raise one arm at a time.",
    replacementIds: ["db-shoulder-press", "pike-shoulder-tap"]
  },

  // ==================== FULL BODY ====================
  {
    id: "inchworm-walkout",
    name: "Inchworm Walkout",
    category: "Full Body",
    targetMuscleGroup: "Full Body, Core, Hamstrings",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand tall, hinge at the hips, and place hands on the floor (bend knees as needed).",
      "Walk your hands forward into a strong plank position.",
      "Walk hands back toward your feet and stand up."
    ],
    sets: 3,
    reps: "6–8",
    restSeconds: 60,
    safetyGuidance: "Bend your knees generously if your hamstrings feel tight.",
    easierAlternative: "Step out to a shorter plank.",
    replacementIds: ["bodyweight-squat", "bird-dog"]
  },
  {
    id: "bird-dog",
    name: "Bird-Dog",
    category: "Full Body",
    targetMuscleGroup: "Core, Back, Glutes",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Start on hands and knees with a neutral spine.",
      "Extend your right arm forward and left leg straight back simultaneously.",
      "Pause briefly, return, and switch sides."
    ],
    sets: 3,
    reps: "8 per side",
    restSeconds: 45,
    safetyGuidance: "Avoid twisting your hips; move slowly.",
    easierAlternative: "Extend only the arm or only the leg.",
    replacementIds: ["inchworm-walkout", "step-back-jack"]
  },
  {
    id: "step-back-jack",
    name: "Low-Impact Step Jack",
    category: "Full Body",
    targetMuscleGroup: "Full Body Conditioning",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand tall and step one foot out to the side while raising arms overhead.",
      "Return to center and repeat on the other side in a steady rhythm."
    ],
    sets: 3,
    reps: "30–45 sec",
    restSeconds: 45,
    safetyGuidance: "Keep knees soft and move at a pace that feels comfortable.",
    easierAlternative: "Raise arms to shoulder height instead of overhead.",
    replacementIds: ["inchworm-walkout", "bird-dog"]
  },
  {
    id: "db-thruster",
    name: "Light Dumbbell Squat to Press",
    category: "Full Body",
    targetMuscleGroup: "Legs, Shoulders, Core",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Hold light dumbbells at shoulder height.",
      "Squat down smoothly, then stand and press the dumbbells overhead in one fluid motion.",
      "Lower weights back to shoulders before the next rep."
    ],
    sets: 3,
    reps: "8–10",
    restSeconds: 75,
    safetyGuidance: "Use light dumbbells and prioritize clean squat form.",
    easierAlternative: "Bodyweight Squat + separate light shoulder press.",
    replacementIds: ["inchworm-walkout", "bird-dog"]
  },
  // ==================== ADDITIONAL GYM MODE EXERCISES ====================
  {
    id: "incline-db-chest-press",
    name: "Incline Dumbbell Bench Press",
    category: "Chest and Triceps",
    targetMuscleGroup: "Upper Chest, Front Shoulders, Triceps",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines", "Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Adjust a sturdy gym bench to a modest 30-degree incline and plant feet firmly on the floor.",
      "Press dumbbells smoothly upward until arms extend without locking elbows.",
      "Lower dumbbells under control toward outer upper chest."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 75,
    safetyGuidance: "Keep wrists stacked above elbows and shoulder blades resting cleanly on the pad.",
    easierAlternative: "Seated Machine Chest Press with lighter pin setting.",
    replacementIds: ["cable-chest-fly", "incline-pushup"]
  },
  {
    id: "seated-cable-row",
    name: "Seated Cable Row",
    category: "Back and Biceps",
    targetMuscleGroup: "Mid-Back, Lats, Biceps",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Sit upright with knees slightly bent against the foot platform and hold the cable attachment with straight torso.",
      "Draw the handle smoothly toward your lower ribs while squeezing shoulder blades together.",
      "Extend arms back forward with control without rounding your lower back."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    safetyGuidance: "Keep your torso steady rather than swinging backward on each pull.",
    easierAlternative: "Lighter resistance pin or Seated Resistance Band Row.",
    replacementIds: ["lat-pulldown", "band-row"]
  },
  {
    id: "cable-bicep-curl",
    name: "Cable Straight-Bar Curl",
    category: "Back and Biceps",
    targetMuscleGroup: "Biceps, Forearms",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Stand tall facing a low cable pulley holding the bar with palms facing up.",
      "Keep upper arms gently beside your sides as you curl the bar toward shoulders.",
      "Lower slowly under tension back to start."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    safetyGuidance: "Choose a manageable weight that lets wrists remain straight.",
    easierAlternative: "Dumbbell Bicep Curl or Resistance Band Curl.",
    replacementIds: ["db-bicep-curl", "lat-pulldown"]
  },
  {
    id: "seated-leg-curl",
    name: "Seated Leg Curl Machine",
    category: "Legs",
    targetMuscleGroup: "Hamstrings",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Adjust the backrest and ankle pad so knees align cleanly with the machine pivot.",
      "Curl legs smoothly downward under the pad until hamstrings engage comfortably.",
      "Return the pad slowly upward without letting weights slam."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 60,
    safetyGuidance: "Adjust seat pads before starting so there is no knee pinch.",
    easierAlternative: "Glute Bridge on a mat.",
    replacementIds: ["leg-press-machine", "glute-bridge"]
  },
  {
    id: "machine-shoulder-press",
    name: "Seated Machine Shoulder Press",
    category: "Shoulders and Core",
    targetMuscleGroup: "Shoulders, Triceps",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Set seat height so handles begin right near shoulder height and keep back supported.",
      "Press handles evenly overhead in a comfortable path.",
      "Lower smoothly under control back to start."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 75,
    safetyGuidance: "Keep lower ribs down against the backrest pad.",
    easierAlternative: "Seated Dumbbell Overhead Press with light dumbbells.",
    replacementIds: ["cable-face-pull", "db-shoulder-press"]
  },
  {
    id: "cable-face-pull",
    name: "Cable Rope Face Pull",
    category: "Shoulders and Core",
    targetMuscleGroup: "Rear Shoulders, Upper Back",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Beginner",
    instructions: [
      "Set rope attachment near upper chest height and grip both ends thumbs pointing back.",
      "Step back gently into a staggered stance and pull rope ends toward cheek level while opening elbows wide.",
      "Return smoothly with arms extending forward."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 60,
    safetyGuidance: "Use light weight and lead gently with elbows and posture.",
    easierAlternative: "Prone Y-T-W Raises on floor mat.",
    replacementIds: ["prone-ytw", "machine-shoulder-press"]
  },
  {
    id: "cable-woodchop",
    name: "Standing Cable Torso Rotation",
    category: "Shoulders and Core",
    targetMuscleGroup: "Obliques, Core",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Intermediate",
    instructions: [
      "Stand side-on to a chest-high cable pulley with feet wider than hips.",
      "With arms extended comfortably, rotate upper torso smoothly across your midline.",
      "Control the return cleanly without twisting lower back sharply."
    ],
    sets: 3,
    reps: "10 per side",
    restSeconds: 60,
    safetyGuidance: "Let hips pivot gently and select light resistance.",
    easierAlternative: "Dead Bug or Bird-Dog on a floor mat.",
    replacementIds: ["dead-bug", "pike-shoulder-tap"]
  },
  {
    id: "cable-squat-row",
    name: "Cable Squat-to-Row Combo",
    category: "Full Body",
    targetMuscleGroup: "Quads, Glutes, Upper Back",
    equipmentTier: "Full gym equipment",
    requiredEquipment: ["Gym Machines"],
    difficulty: "Intermediate",
    instructions: [
      "Hold a mid-height cable handle with arms extended and sit hips back into a comfortable squat.",
      "Stand tall cleanly while pulling the cable handle smoothly toward ribs.",
      "Extend arms back out as you descend smoothly into the next squat."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 75,
    safetyGuidance: "Keep heels grounded and avoid snapping back during the row.",
    easierAlternative: "Bodyweight Squat followed separately by Seated Cable Row.",
    replacementIds: ["inchworm-walkout", "bodyweight-squat"]
  },

  // ==================== UPPER BODY EXPANSION ====================
  {
    id: "wall-pushup",
    name: "Wall Push-Ups",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Chest, Shoulders, Triceps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand about an arm's length facing a clear sturdy wall with feet shoulder-width apart.",
      "Place palms flat on the wall slightly wider than chest height.",
      "Bend elbows gently to lean your chest toward the wall while keeping heels down.",
      "Press evenly back to upright posture without locking elbows."
    ],
    sets: 3,
    reps: "10–12",
    restSeconds: 45,
    safetyGuidance: "Move feet closer to the wall if you want less pressure on your wrists or shoulders.",
    easierAlternative: "Seated Arm Press forward without leaning onto a wall.",
    replacementIds: ["incline-pushup", "arm-circles"]
  },
  {
    id: "knee-pushup",
    name: "Knee Push-Ups",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Chest, Triceps, Core",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Kneel comfortably on a soft surface or mat and place hands slightly wider than shoulders.",
      "Keep a straight diagonal line from knees through hips to shoulders.",
      "Lower your chest smoothly with elbows angled back roughly 45 degrees.",
      "Press firmly through your palms back to starting position."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 60,
    safetyGuidance: "Place a folded towel or cushion under knees if needed; do not sag your lower back.",
    easierAlternative: "Incline Push-Up or Wall Push-Ups.",
    replacementIds: ["incline-pushup", "wall-pushup"]
  },
  {
    id: "standing-shoulder-taps",
    name: "Wall / Elevated Shoulder Taps",
    category: "Shoulders and Core",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Shoulders, Core, Upper Back",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand in an incline lean with hands braced on a wall or counter, body straight.",
      "Keep hips steady and lift one hand smoothly to lightly tap your opposite shoulder.",
      "Return the hand slowly and alternate sides under control."
    ],
    sets: 3,
    reps: "10–14 taps total",
    restSeconds: 45,
    safetyGuidance: "Widen feet for extra balance and avoid twisting hips side to side.",
    easierAlternative: "Keep both hands planted in a gentle wall hold without alternating.",
    replacementIds: ["pike-shoulder-tap", "arm-circles"]
  },
  {
    id: "arm-circles",
    name: "Controlled Arm Circles",
    category: "Shoulders and Core",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Shoulders, Upper Back",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand or sit tall with arms extended gently out to your sides at or slightly below shoulder height.",
      "Draw slow, smooth circles forward for 15–20 seconds while keeping shoulders relaxed away from ears.",
      "Pause briefly and repeat in the reverse direction."
    ],
    sets: 2,
    reps: "30 sec (both directions)",
    restSeconds: 30,
    safetyGuidance: "Keep circles small and comfortable if your shoulders feel tight.",
    easierAlternative: "Bent-elbow shoulder circles with hands resting lightly on shoulders.",
    replacementIds: ["wall-angels", "shoulder-rolls"]
  },
  {
    id: "wall-angels",
    name: "Wall Angels",
    category: "Back and Biceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Upper Back, Posture, Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand with feet a few inches from a wall and rest upper back and gently tucked chin lightly against it.",
      "Bend arms into a 'goalpost' shape with backs of forearms facing the wall.",
      "Slide arms slowly upward as far as comfortable without arching ribs away, then glide back down."
    ],
    sets: 2,
    reps: "8–10 slow reps",
    restSeconds: 45,
    safetyGuidance: "Only slide as high as your arms move pain-free without lower-back arching.",
    easierAlternative: "Seated or standing W-to-Y arm lifts away from the wall.",
    replacementIds: ["prone-ytw", "arm-circles"]
  },

  // ==================== LOWER BODY EXPANSION ====================
  {
    id: "chair-squat",
    name: "Chair Squats (Sit-to-Stand)",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Quads, Glutes",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand directly in front of a sturdy, non-rolling chair with feet shoulder-width apart.",
      "Shift your hips back softly and lower with control until your glutes lightly touch the seat.",
      "Press through mid-foot and heels to stand tall smoothly."
    ],
    sets: 3,
    reps: "8–12",
    restSeconds: 60,
    safetyGuidance: "Keep knees tracking comfortably above toes and stop anytime if knee pinching occurs.",
    easierAlternative: "Place a cushion on the chair to raise seat height slightly.",
    replacementIds: ["bodyweight-squat", "glute-bridge"]
  },
  {
    id: "supported-lunge",
    name: "Wall or Chair Supported Split Lunge",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Quads, Glutes, Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand beside a counter, sturdy chair, or wall with one hand resting lightly for support.",
      "Step one foot comfortably backward in a staggered stance with rear heel lifted.",
      "Bend both knees gently to dip straight down within a comfortable range, then press back up."
    ],
    sets: 3,
    reps: "8 per side",
    restSeconds: 60,
    safetyGuidance: "Use shorter stance length and smaller depth to keep knees feeling secure.",
    easierAlternative: "Chair Squats or shallow static split-stance holds.",
    replacementIds: ["reverse-lunge", "chair-squat"]
  },
  {
    id: "step-up",
    name: "Controlled Step-Ups",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Quads, Glutes, Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Stand facing a sturdy low stair or aerobic step, near a rail or wall if desired.",
      "Plant your whole lead foot securely on the step and press smoothly up to bring the other foot alongside.",
      "Step back down with control one foot at a time."
    ],
    sets: 3,
    reps: "8–10 per side",
    restSeconds: 60,
    safetyGuidance: "Use a low, rock-solid platform and never rush the step-down phase.",
    easierAlternative: "Low stair step-up holding handrail or Bodyweight Calf Raises.",
    replacementIds: ["chair-squat", "reverse-lunge"]
  },
  {
    id: "side-leg-raise",
    name: "Side Leg Raises",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Outer Hips, Glutes, Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand holding a chair back lightly (or lie comfortably on your side on a mat).",
      "Keep torso upright and toes facing forward as you lift one straight leg softly out to the side.",
      "Lower slowly with control instead of swinging."
    ],
    sets: 3,
    reps: "10–12 per side",
    restSeconds: 45,
    safetyGuidance: "Avoid leaning torso far to the opposite side; lift only to a gentle hip-squeeze range.",
    easierAlternative: "Smaller range side lifts while seated gently on a bench edge.",
    replacementIds: ["glute-bridge", "calf-raise"]
  },

  // ==================== CORE & STABILITY EXPANSION ====================
  {
    id: "modified-plank",
    name: "Modified Plank (Incline or Knees)",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Core, Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Brace forearms or palms against a sturdy elevated counter, wall, or kneeling on a soft mat.",
      "Draw ribs gently down and keep neck long so ears align with shoulders.",
      "Hold steady breathing naturally for 15–30 seconds without lower-back sagging."
    ],
    sets: 3,
    reps: "20–30 sec",
    restSeconds: 45,
    safetyGuidance: "Choose the higher counter/wall incline whenever wrists or lower back feel strained.",
    easierAlternative: "Standing Wall Plank hold.",
    replacementIds: ["forearm-plank", "dead-bug"]
  },
  {
    id: "standing-knee-raise",
    name: "Standing Controlled Knee Raises",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Lower Core, Hip Flexors, Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand tall near a wall or chair for optional fingertip support.",
      "Brace core softly and lift one knee smoothly toward hip height without rounding your lower back.",
      "Lower foot softly and alternate sides in a steady rhythm."
    ],
    sets: 3,
    reps: "12–16 total",
    restSeconds: 45,
    safetyGuidance: "Focus on staying tall rather than swinging the torso backward.",
    easierAlternative: "Seated Alternating Knee Lifts in a sturdy chair.",
    replacementIds: ["march-in-place", "single-leg-balance"]
  },
  {
    id: "heel-taps",
    name: "Supine Alternating Heel Taps",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Core, Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Lie on your back on a comfortable surface with knees bent and lower back gently resting neutral.",
      "Lift feet briefly so shins hover comfortably, or start with feet resting flat.",
      "Tap one heel lightly toward the floor while maintaining relaxed steady breathing, then switch sides."
    ],
    sets: 3,
    reps: "10–12 per side",
    restSeconds: 45,
    safetyGuidance: "Keep one foot grounded while tapping the other leg if your lower back arches.",
    easierAlternative: "Single-leg March from floor with alternating grounded feet.",
    replacementIds: ["dead-bug", "bird-dog"]
  },
  {
    id: "single-leg-balance",
    name: "Single-Leg Balance Hold",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Ankles, Hips, Core Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand beside a sturdy chair, counter, or wall within easy reach.",
      "Shift weight evenly onto one foot, keeping supporting knee soft (not locked).",
      "Hover opposite foot just above the floor for 15–30 seconds, breathing evenly, then switch legs."
    ],
    sets: 2,
    reps: "20–30 sec per side",
    restSeconds: 30,
    safetyGuidance: "Keep fingertips lightly on support if balance feels uncertain.",
    easierAlternative: "Heel-to-Toe Tandem Stand with both feet touching the floor.",
    replacementIds: ["standing-knee-raise", "calf-raise"]
  },

  // ==================== CARDIO & MOVEMENT EXPANSION ====================
  {
    id: "march-in-place",
    name: "Marching in Place",
    category: "Full Body",
    muscleGroupCategory: "Cardio & Movement",
    targetMuscleGroup: "Cardiovascular, Legs, Posture",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand upright with relaxed shoulders and feet hip-width apart.",
      "Lift knees gently in an alternating march while swinging bent arms naturally.",
      "Maintain a conversational pace you can sustain smoothly."
    ],
    sets: 3,
    reps: "45–60 sec",
    restSeconds: 30,
    safetyGuidance: "Keep steps soft and quiet on flat flooring; hold a chair gently if dizzy.",
    easierAlternative: "Seated Marching in a chair with gentle arm swings.",
    replacementIds: ["step-touches", "brisk-walk"]
  },
  {
    id: "step-touches",
    name: "Rhythmic Step Touches",
    category: "Full Body",
    muscleGroupCategory: "Cardio & Movement",
    targetMuscleGroup: "Cardiovascular, Hips, Coordination",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Step your right foot smoothly out to the right and bring left foot to tap gently beside it.",
      "Immediately step left foot out to the left and bring right foot to tap beside it.",
      "Add relaxed arm swings or light curls as you find an enjoyable tempo."
    ],
    sets: 3,
    reps: "45–60 sec",
    restSeconds: 30,
    safetyGuidance: "Ensure clear floor space around you and avoid sharp pivoting twists.",
    easierAlternative: "Smaller, slower side steps with hands resting comfortably on hips.",
    replacementIds: ["march-in-place", "step-back-jack"]
  },
  {
    id: "dance-movement",
    name: "Free-Flow Dance Step Groove",
    category: "Full Body",
    muscleGroupCategory: "Cardio & Movement",
    targetMuscleGroup: "Cardiovascular, Rhythm, Full Body",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Pick comfortable upbeat music (or set your own count) and begin with easy step touches.",
      "Alternate 4 forward/back box steps with 4 gentle arm reaches or shoulder grooves.",
      "Stay light on your feet and keep movement playful at a steady conversational breath."
    ],
    sets: 3,
    reps: "60 sec",
    restSeconds: 30,
    safetyGuidance: "Wear grippy footwear or stay barefoot on non-slip flooring cleanly.",
    easierAlternative: "Steady Step Touches with smaller arm swings.",
    replacementIds: ["step-touches", "beginner-aerobic-flow"]
  },
  {
    id: "beginner-aerobic-flow",
    name: "Beginner Low-Impact Aerobic Flow",
    category: "Full Body",
    muscleGroupCategory: "Cardio & Movement",
    targetMuscleGroup: "Cardiovascular, Endurance, Coordination",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Combine 20 seconds of Marching in Place, 20 seconds of Step Touches, and 20 seconds of Easy Overhead/Forward Reaches.",
      "Move continuously at a moderate rhythm without any jumping.",
      "Slow pace gradually at the end to let heart rate settle."
    ],
    sets: 3,
    reps: "60 sec flow",
    restSeconds: 45,
    safetyGuidance: "Slow down or march quietly if breathing ever feels rushed.",
    easierAlternative: "Continuous easy Marching in Place.",
    replacementIds: ["step-back-jack", "march-in-place"]
  },

  // ==================== STRETCHING & MOBILITY EXPANSION ====================
  {
    id: "neck-mobility",
    name: "Gentle Neck Mobility",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["warmup", "between"],
    targetMuscleGroup: "Neck, Upper Traps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Sit or stand upright with shoulders resting loose and relaxed downward.",
      "Slowly turn your head side to side within a pain-free range, pausing briefly each side.",
      "Follow with gentle ear-toward-shoulder tilts without forcing full stretch."
    ],
    sets: 2,
    reps: "5 slow turns per side",
    restSeconds: 20,
    safetyGuidance: "Never roll your neck forcefully backward or push with your hands; stop if dizziness occurs.",
    easierAlternative: "Tiny 20-degree horizontal chin turns only.",
    replacementIds: ["shoulder-rolls", "arm-stretches"]
  },
  {
    id: "shoulder-rolls",
    name: "Smooth Shoulder Rolls",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["warmup", "between"],
    targetMuscleGroup: "Shoulders, Upper Back",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand or sit comfortably with arms hanging loosely by your sides.",
      "Elevate shoulders gently upward, sweep backward, and melt them down into relaxed alignment.",
      "Repeat smoothly backward 8 times, then gently forward."
    ],
    sets: 2,
    reps: "8–10 slow circles",
    restSeconds: 20,
    safetyGuidance: "Keep neck soft and avoid clenching fists during rotation.",
    easierAlternative: "Single-shoulder slow rolls one side at a time.",
    replacementIds: ["arm-circles", "neck-mobility"]
  },
  {
    id: "arm-stretches",
    name: "Cross-Body & Triceps Arm Stretch",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["cooldown", "flexibility"],
    targetMuscleGroup: "Rear Shoulders, Triceps, Arms",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Draw one arm softly across your chest below chin level and support lightly with opposite forearm.",
      "Hold cleanly for 20 seconds while keeping shoulder blade down, then switch arms.",
      "Optionally follow with a gentle overhead triceps reach behind neck if shoulder range permits."
    ],
    sets: 2,
    reps: "20 sec per arm",
    restSeconds: 20,
    safetyGuidance: "Avoid pulling directly on elbow joints and skip the overhead reach if rotator cuffs feel tender.",
    easierAlternative: "Cross-body lower chest hug with bent elbow.",
    replacementIds: ["chest-stretch", "shoulder-rolls"]
  },
  {
    id: "chest-stretch",
    name: "Standing Doorway / Clasp Chest Stretch",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["cooldown", "flexibility"],
    targetMuscleGroup: "Chest, Front Shoulders, Posture",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand in an open doorway with forearms resting lightly on the frame, elbows near shoulder height (or interlace hands gently behind hips).",
      "Take a tiny step forward until you feel an easy broad stretch across chest.",
      "Hold comfortably for 20–30 seconds breathing steadily."
    ],
    sets: 2,
    reps: "25 sec hold",
    restSeconds: 20,
    safetyGuidance: "Lower elbow height along the doorway if front shoulders feel tight or pinched.",
    easierAlternative: "Hands resting lightly on lower back squeezing shoulder blades softly.",
    replacementIds: ["wall-angels", "arm-stretches"]
  },
  {
    id: "childs-pose",
    name: "Relaxed Child's Pose",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["cooldown", "flexibility"],
    targetMuscleGroup: "Lower Back, Hips, Lats",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Kneel softly on a mat or folded towel with big toes together and knees comfortably wide.",
      "Sit hips smoothly back toward heels as arms reach comfortably forward on the floor.",
      "Rest forehead gently toward the floor or a cushion and breathe slowly."
    ],
    sets: 2,
    reps: "30–40 sec hold",
    restSeconds: 20,
    safetyGuidance: "Keep hips higher or place a pillow behind knees if deep knee bending feels uncomfortable.",
    easierAlternative: "Seated Forward Fold over thighs from a sturdy chair.",
    replacementIds: ["cat-cow-mobility", "gentle-full-body-stretch"]
  },
  {
    id: "seated-spinal-rotation",
    name: "Gentle Seated Spinal Rotation",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["between", "flexibility"],
    targetMuscleGroup: "Mid-Back, Spine Mobility",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Sit tall on a sturdy chair or upright cross-legged on a cushion with spine long.",
      "Exhale smoothly and rotate ribs gently to one side, resting hands comfortably on opposite thigh.",
      "Hold 2–3 calm breaths, return cleanly to center, and rotate the other side."
    ],
    sets: 2,
    reps: "3 breaths per side",
    restSeconds: 20,
    safetyGuidance: "Never yank on the chair to force twist depth; keep movement smooth and mild.",
    easierAlternative: "Gentle shoulder turn only while resting arms across chest.",
    replacementIds: ["thoracic-rotation", "cat-cow-mobility"]
  },
  {
    id: "hip-circles-mobility",
    name: "Standing / Supported Hip Mobility Circles",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["warmup", "between"],
    targetMuscleGroup: "Hips, Pelvis, Lower Mobility",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand with feet slightly wider than hips and hands lightly resting on hips or a counter.",
      "Draw slow, smooth circles with your pelvis in one direction, easing stiff corners cleanly.",
      "Reverse direction smoothly after 6–8 circles."
    ],
    sets: 2,
    reps: "6–8 circles each way",
    restSeconds: 20,
    safetyGuidance: "Keep circles mild if lower back feels stiff.",
    easierAlternative: "Seated pelvic tilts forward and back on a firm chair.",
    replacementIds: ["hip-90-90", "cat-cow-mobility"]
  },
  {
    id: "standing-quad-stretch",
    name: "Supported Standing Quadriceps Stretch",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["cooldown", "flexibility"],
    targetMuscleGroup: "Quads, Front Thighs, Hips",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand tall next to a wall or counter for firm hand balance.",
      "Bend one knee gently to hold your ankle/pant cuff behind you, keeping knees fairly close together.",
      "Stand tall without arching lower back, hold 20–25 seconds, and repeat other leg."
    ],
    sets: 2,
    reps: "20–25 sec per side",
    restSeconds: 20,
    safetyGuidance: "Use a strap/towel around ankle OR switch to the easier alternative if knee flexion or balance is tight.",
    easierAlternative: "Side-lying quadriceps stretch on a mat or resting top of foot lightly back on a low chair.",
    replacementIds: ["hamstring-stretch", "calf-stretch"]
  },
  {
    id: "hamstring-stretch",
    name: "Seated / Heel-Forward Hamstring Stretch",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["cooldown", "flexibility"],
    targetMuscleGroup: "Hamstrings, Back of Thighs",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Sit upright near the edge of a sturdy chair and extend one heel softly forward with knee slightly soft.",
      "Keep spine straight and hinge forward slightly at hips until you feel a mild stretch along the back of the thigh.",
      "Hold calmly 20–30 seconds, breathing normally, then switch legs."
    ],
    sets: 2,
    reps: "25 sec per side",
    restSeconds: 20,
    safetyGuidance: "Avoid rounding lower back or bouncing down toward toes; slight knee bend protects behind-the-knee tendons.",
    easierAlternative: "Reduce forward hip lean to stay upright with gentle heel extension.",
    replacementIds: ["standing-quad-stretch", "calf-stretch"]
  },
  {
    id: "calf-stretch",
    name: "Wall Calf Stretch",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["cooldown", "flexibility"],
    targetMuscleGroup: "Calves, Achilles, Ankles",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Face a wall and place both hands lightly against it at chest height.",
      "Step one foot comfortably back with rear knee straight and heel grounded flat on the floor.",
      "Lean torso lightly forward until a gentle calf stretch arrives; hold 25 seconds per leg."
    ],
    sets: 2,
    reps: "25 sec per side",
    restSeconds: 20,
    safetyGuidance: "Step the back foot slightly closer if Achilles tendon tension feels sharp.",
    easierAlternative: "Seated ankle dorsiflexion flex-and-point pulls.",
    replacementIds: ["ankle-circles", "hamstring-stretch"]
  },
  {
    id: "ankle-circles",
    name: "Smooth Ankle Circles",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["warmup", "between"],
    targetMuscleGroup: "Ankles, Feet, Lower Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Sit comfortably or stand holding a wall/chair lightly while lifting one foot slightly off the ground.",
      "Trace slow, complete circles with your toes clockwise 8 times, then counterclockwise 8 times.",
      "Repeat smoothly on the opposite ankle."
    ],
    sets: 2,
    reps: "8 circles each way",
    restSeconds: 15,
    safetyGuidance: "Move gently within comfortable ankle stiffness without forcing popping.",
    easierAlternative: "Seated heel-toe rock raises with both feet touching floor.",
    replacementIds: ["calf-stretch", "calf-raise"]
  },
  {
    id: "gentle-full-body-stretch",
    name: "Gentle Full-Body Unwind Stretch",
    category: "Stretching and Mobility",
    muscleGroupCategory: "Stretching & Mobility",
    stretchRoles: ["cooldown", "flexibility"],
    targetMuscleGroup: "Full Body, Spine, Chest, Hips",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Inhale smoothly while reaching both arms comfortably upward toward the ceiling (or wide Y-stretch).",
      "Exhale softly as you hinge into a comfortable soft-knee stretch or tall side-bend reach left and right.",
      "Finish with 3 slow relaxed breaths letting shoulders drop cleanly."
    ],
    sets: 2,
    reps: "45 sec gentle flow",
    restSeconds: 20,
    safetyGuidance: "Keep knees unlocked during any standing fold and avoid breath-holding.",
    easierAlternative: "Seated overhead reach + side reaches on a chair.",
    replacementIds: ["childs-pose", "chest-stretch"]
  },
  {
    id: "tandem-balance",
    name: "Supported Tandem Stance Balance",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Ankles, Hips, Core Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand upright beside a sturdy counter, wall, or high chair back with light fingertip contact ready.",
      "Place one foot directly ahead of the other heel-to-toe as if standing cleanly along a straight line.",
      "Hold tall posture with gentle breathing for 20–30 seconds, then swap foot positions."
    ],
    sets: 2,
    reps: "20–30 sec per side",
    restSeconds: 30,
    safetyGuidance: "Widen stance horizontally slightly if narrow heel-to-toe feels unsteady.",
    easierAlternative: "Staggered split stance with feet shoulder-width apart sideways.",
    replacementIds: ["single-leg-balance", "standing-knee-raise"]
  },
  {
    id: "standing-weight-shift",
    name: "Controlled Weight-Shift Balance",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Ankles, Hips, Postural Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    instructions: [
      "Stand with feet hip-width apart next to a chair back or wall with knees softly unlocked.",
      "Smoothly shift weight calmly over onto your right foot for 2–3 seconds without locking your knee.",
      "Glide steadily across to your left foot with upright posture."
    ],
    sets: 2,
    reps: "10 slow shifts per side",
    restSeconds: 30,
    safetyGuidance: "Keep both feet planted or lift the light heel only an inch off the floor.",
    easierAlternative: "Smaller lateral sway with fingertips grounded on a counter.",
    replacementIds: ["single-leg-balance", "calf-raise"]
  },

  // ==================== EXPANDED INTERMEDIATE & EXPERIENCED PROGRESSIONS ====================
  {
    id: "tempo-pushup",
    name: "Tempo Push-Up (3-Sec Lowering)",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Chest, Triceps, Front Shoulders, Core",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Set up in a solid high plank with palms directly under shoulders and torso braced.",
      "Lower slowly over a calm 3-second count until chest hovers smoothly near the floor.",
      "Pause briefly without resting down, then press back up with steady control."
    ],
    sets: 3,
    reps: "6–10 slow tempo",
    restSeconds: 75,
    safetyGuidance: "Switch to hands on a bench or drop gently to knees before hips sag.",
    easierAlternative: "Incline Push-Up at a 2-second lowering count.",
    replacementIds: ["standard-pushup", "incline-pushup"]
  },
  {
    id: "decline-pushup",
    name: "Elevated-Feet Decline Push-Up",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Upper Chest, Front Shoulders, Triceps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Place toes securely on a low, sturdy step or sofa edge and set hands flat under shoulders.",
      "Keep hips aligned smoothly with ribs and heels without letting the lower back arch.",
      "Lower chest cleanly between thumbs, then press back to full controlled plank."
    ],
    sets: 3,
    reps: "6–12",
    restSeconds: 75,
    safetyGuidance: "Use a low elevation height first and stop if wrists or shoulders pinch.",
    easierAlternative: "Standard Push-Up or Incline Push-Up.",
    replacementIds: ["standard-pushup", "close-grip-pushup"]
  },
  {
    id: "archer-pushup",
    name: "Archer Shift Push-Up",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Chest, Triceps, Core Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Set hands slightly wider than shoulder-width in a strong high plank.",
      "Bend one arm as you shift smoothly toward that hand while the opposite arm stays long.",
      "Press cleanly back to center and alternate sides under steady control."
    ],
    sets: 3,
    reps: "4–6 per side",
    restSeconds: 90,
    safetyGuidance: "Avoid dropping fast into either shoulder; keep hips level.",
    easierAlternative: "Wide-stance Incline Push-Up or Tempo Push-Up.",
    replacementIds: ["close-grip-pushup", "tempo-pushup"]
  },
  {
    id: "pike-pushup",
    name: "Elevated-Hip Pike Push-Up",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Shoulders, Upper Chest, Triceps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Walk feet a short step closer from plank so hips lift gently into an inverted-V angle.",
      "Keep knees softly unlocked if hamstrings feel tight and gaze toward your toes.",
      "Lower head smoothly slightly forward of fingers, then press evenly back up."
    ],
    sets: 3,
    reps: "6–10",
    restSeconds: 75,
    safetyGuidance: "Reduce hip height into high-incline wall pike push-ups if overhead load feels strong.",
    easierAlternative: "Wall / Elevated Shoulder Taps or Seated Overhead Press.",
    replacementIds: ["incline-pushup", "db-shoulder-press"]
  },
  {
    id: "alternating-db-floor-press",
    name: "Alternating Dumbbell Floor Press",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Chest, Triceps, Core Anti-Rotation",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Lie flat on a mat with knees bent and hold two dumbbells above your chest.",
      "Lower your right elbow calmly until triceps touches the floor while keeping the left arm steady.",
      "Press back up cleanly and alternate sides with a quiet, stable torso."
    ],
    sets: 3,
    reps: "8–12 per side",
    restSeconds: 60,
    safetyGuidance: "Keep lower back comfortably resting on the floor without twisting.",
    easierAlternative: "Two-arm Dumbbell Floor Press.",
    replacementIds: ["db-floor-press", "incline-db-chest-press"]
  },
  {
    id: "single-arm-db-triceps-ext",
    name: "Single-Arm Overhead Triceps Extension",
    category: "Chest and Triceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Triceps, Shoulder Stability",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Experienced",
    instructions: [
      "Sit tall on a bench holding a light-to-moderate dumbbell vertically with one hand overhead.",
      "Steadier opposite hand lightly supports upper arm as elbow bends backward smoothly.",
      "Extend evenly overhead without arching ribs, then complete all reps per side."
    ],
    sets: 3,
    reps: "8–10 per side",
    restSeconds: 60,
    safetyGuidance: "Never force elbow range behind your neck if triceps feels pinched.",
    easierAlternative: "Two-hand Seated Dumbbell Overhead Extension.",
    replacementIds: ["db-triceps-extension", "triceps-bench-dip"]
  },
  {
    id: "band-pull-apart",
    name: "Standing Resistance-Band Pull-Apart",
    category: "Back and Biceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Rear Shoulders, Upper Back",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Resistance Bands"],
    difficulty: "Intermediate",
    instructions: [
      "Stand tall holding a resistance band at chest height with arms straight forward.",
      "Draw hands out smoothly wide until the band approaches mid-chest, squeezing shoulder blades.",
      "Return calmly under steady band control without shrugging."
    ],
    sets: 3,
    reps: "12–15",
    restSeconds: 45,
    safetyGuidance: "Keep ribs stacked softly down instead of arching lower back.",
    easierAlternative: "Prone Y-T-W Raises or Seated Band Row.",
    replacementIds: ["band-row", "wall-angels"]
  },
  {
    id: "hammer-curl",
    name: "Alternating Dumbbell Hammer Curl",
    category: "Back and Biceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Biceps, Forearms",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Stand tall holding dumbbells at your sides with palms facing inward cleanly toward thighs.",
      "Curl one dumbbell smoothly upward keeping elbow pinned gently near your ribs.",
      "Lower under control and alternate sides without swaying."
    ],
    sets: 3,
    reps: "10–12 per side",
    restSeconds: 45,
    safetyGuidance: "Use weights you can control without leaning backward.",
    easierAlternative: "Seated Resistance Band Bicep Curl.",
    replacementIds: ["db-bicep-curl", "band-bicep-curl"]
  },
  {
    id: "prone-swimmer",
    name: "Prone Scapular Swimmer Reach",
    category: "Back and Biceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Upper Back, Shoulders, Posture",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Lie face down comfortably on a mat with arms reaching overhead slightly off the floor.",
      "Sweep both arms out in a wide low arc down beside hips while rotating palms smoothly upward.",
      "Reverse back overhead without touching down quickly between reps."
    ],
    sets: 3,
    reps: "6–8 slow arcs",
    restSeconds: 45,
    safetyGuidance: "Keep nose pointing slightly down to protect neck comfort.",
    easierAlternative: "Reverse Snow Angel with arms sliding lightly over the floor.",
    replacementIds: ["reverse-snow-angel", "prone-ytw"]
  },
  {
    id: "single-arm-db-row",
    name: "Staggered Single-Arm Dumbbell Row",
    category: "Back and Biceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Lats, Upper Back, Core",
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Dumbbells"],
    difficulty: "Experienced",
    instructions: [
      "Step into a staggered stance resting one forearm or hand cleanly on a bench/thigh for support.",
      "Let the working arm hang long beneath your shoulder with back flat and long.",
      "Pull dumbbell smoothly toward your hip pocket, pause briefly, and lower calmly."
    ],
    sets: 3,
    reps: "8–12 per side",
    restSeconds: 60,
    safetyGuidance: "Keep spine neutral without jerking shoulder upward toward ear.",
    easierAlternative: "Two-arm Dumbbell Bent-Over Row with lighter dumbbells.",
    replacementIds: ["db-bent-row", "band-row"]
  },
  {
    id: "renegade-row-reach",
    name: "High Plank Alternating Row / Reach",
    category: "Back and Biceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Upper Back, Core Anti-Rotation, Shoulders",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Set feet slightly wide in a stable high plank so hips stay level when one hand lifts.",
      "Row one elbow deliberately toward your ribcage (using bodyweight tension or light dumbbell), pause 1 second.",
      "Return palm softly beneath shoulder and alternate without hip twisting."
    ],
    sets: 3,
    reps: "6–8 per side",
    restSeconds: 75,
    safetyGuidance: "Perform from elevated incline bench or knees if hips shift sharply.",
    easierAlternative: "Bodyweight Table Row or Incline Shoulder Taps.",
    replacementIds: ["doorframe-row", "pike-shoulder-tap"]
  },
  {
    id: "towel-iso-row",
    name: "Isometric Towel / Table Suspension Row",
    category: "Back and Biceps",
    muscleGroupCategory: "Upper Body",
    targetMuscleGroup: "Mid-Back, Lats, Biceps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Set a sturdy bar, doorframe anchor, or heavy table safely tested for body weight.",
      "Pull chest upward toward hands cleanly and pause smoothly for 2 full seconds at the top.",
      "Extend arms back out slowly under control."
    ],
    sets: 3,
    reps: "6–8 controlled holds",
    restSeconds: 75,
    safetyGuidance: "Always test grip and support stability before leaning body weight back.",
    easierAlternative: "Upright Doorframe Row with smaller lean angle.",
    replacementIds: ["doorframe-row", "prone-swimmer"]
  },
  {
    id: "single-leg-glute-bridge",
    name: "Single-Leg Glute Bridge",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Glutes, Hamstrings, Core",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Lie flat on your back with right foot planted close to glutes and left knee tucked gently at 90 degrees.",
      "Press cleanly through your right heel to lift hips until torso aligns with thigh.",
      "Lower gently without hips tilting sideways, finish set, and switch legs."
    ],
    sets: 3,
    reps: "8–12 per side",
    restSeconds: 60,
    safetyGuidance: "Return immediately to two-foot Glute Bridge if hamstring cramps or lower back arches.",
    easierAlternative: "Standard two-foot Glute Bridge.",
    replacementIds: ["glute-bridge", "reverse-lunge"]
  },
  {
    id: "split-squat",
    name: "Controlled Static Split Squat",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Quads, Glutes, Hip Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Step comfortably into a long staggered stance with torso upright and hips square forward.",
      "Lower back knee smoothly straight down toward the mat while front knee tracks over midfoot.",
      "Drive steadily through front midfoot back to tall split stance."
    ],
    sets: 3,
    reps: "8–12 per side",
    restSeconds: 60,
    safetyGuidance: "Keep a chair back nearby if balance drifts sideways.",
    easierAlternative: "Wall or Chair Supported Split Lunge.",
    replacementIds: ["supported-lunge", "reverse-lunge"]
  },
  {
    id: "pause-bodyweight-squat",
    name: "3-Second Tempo Pause Squat",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Quads, Glutes, Knee Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Stand shoulder-width apart and lower slowly over 2–3 seconds to your comfortable squat depth.",
      "Hold the bottom position steadily for 3 calm seconds keeping chest lifted and heels grounded.",
      "Press strongly upward back to full standing posture."
    ],
    sets: 3,
    reps: "8–10 paused reps",
    restSeconds: 75,
    safetyGuidance: "Squat only as low as ankles and knees remain pain-free.",
    easierAlternative: "Bodyweight Squat or Chair Squat.",
    replacementIds: ["bodyweight-squat", "goblet-squat"]
  },
  {
    id: "bulgarian-split-squat",
    name: "Rear-Foot Elevated Split Squat",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Quads, Glutes, Single-Leg Control",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Place the top of your back foot gently on a low couch/bench edge behind you.",
      "Lower front thigh smoothly toward comfortable parallel depth without rushing.",
      "Drive evenly through the front heel to stand tall."
    ],
    sets: 3,
    reps: "6–10 per side",
    restSeconds: 75,
    safetyGuidance: "Use a low step height (6–12 inches) or switch to floor Split Squat if knees feel strained.",
    easierAlternative: "Controlled Static Split Squat on level floor.",
    replacementIds: ["split-squat", "reverse-lunge"]
  },
  {
    id: "single-leg-rdl-reach",
    name: "Single-Leg Balance Hinge Reach",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Hamstrings, Glutes, Foot & Ankle Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Stand tall near a wall or chair with weight grounded on one softly unlocked knee.",
      "Hinge calmly from the hips as the opposite leg reaches cleanly behind you in a long line.",
      "Squeeze standing glute to rise smoothly tall without rounding lower back."
    ],
    sets: 3,
    reps: "6–10 per side",
    restSeconds: 60,
    safetyGuidance: "Tap the free toe down lightly anytime balance wobbles.",
    easierAlternative: "Staggered Kickstand Hinge or Controlled Weight-Shift Balance.",
    replacementIds: ["standing-weight-shift", "single-leg-balance"]
  },
  {
    id: "lateral-lunge",
    name: "Side Lunge & Balance Drive",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Outer Glutes, Inner Thighs, Quads, Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Stand tall and take a controlled wide step out to the right keeping toes pointing forward.",
      "Sit hips softly back onto the stepping leg while keeping the opposite leg straight.",
      "Push cleanly back to standing tall on one foot briefly before stepping down."
    ],
    sets: 3,
    reps: "8–10 per side",
    restSeconds: 60,
    safetyGuidance: "Take a smaller lateral step if inner thigh stretch feels strong.",
    easierAlternative: "Standing Side Leg Raises beside a chair.",
    replacementIds: ["side-leg-raise", "step-up"]
  },
  {
    id: "single-leg-calf-raise",
    name: "Single-Leg Supported Calf Raise",
    category: "Legs",
    muscleGroupCategory: "Lower Body",
    targetMuscleGroup: "Calves, Achilles, Ankle Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Stand on one foot near a wall or chair for light fingertip steadiness.",
      "Press cleanly onto the ball of your foot to maximum comfortable heel height.",
      "Lower slowly over 2–3 seconds without bouncing at the bottom."
    ],
    sets: 3,
    reps: "10–12 per side",
    restSeconds: 45,
    safetyGuidance: "Perform both feet together if calf or Achilles tendon feels tight.",
    easierAlternative: "Two-foot Standing Calf Raise.",
    replacementIds: ["calf-raise", "standing-weight-shift"]
  },
  {
    id: "side-plank-knee",
    name: "Modified Side Plank Reach",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Obliques, Lateral Core, Hips",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Lie on your side with bottom elbow cleanly under your shoulder and bottom knee bent back 90 degrees.",
      "Lift hips cleanly off the mat until torso aligns in a straight diagonal from head to knee.",
      "Hold steady breath cleanly for 20 seconds per side."
    ],
    sets: 2,
    reps: "20 sec per side",
    restSeconds: 45,
    safetyGuidance: "Stop if bottom shoulder feels compressed; keep elbow softly stacked under shoulder.",
    easierAlternative: "Supine Alternating Heel Taps.",
    replacementIds: ["forearm-plank", "heel-taps"]
  },
  {
    id: "side-plank-full",
    name: "Full Side Plank Hip Hold",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Obliques, Deep Core, Glute Medius",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Stack feet cleanly or stagger top foot in front, resting on bottom forearm under shoulder.",
      "Press hips steadily upward into a crisp straight line from crown to heels.",
      "Hold calm breathing without letting ribs dip downward."
    ],
    sets: 3,
    reps: "20–30 sec per side",
    restSeconds: 45,
    safetyGuidance: "Drop bottom knee gently anytime shoulder fatigue arrives.",
    easierAlternative: "Modified Side Plank Reach on knees.",
    replacementIds: ["side-plank-knee", "forearm-plank"]
  },
  {
    id: "plank-up-down",
    name: "Forearm-to-Palm Plank Walk",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Core, Shoulders, Triceps",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Start in a steady forearm plank with feet slightly wider than hip-width.",
      "Place one palm beneath shoulder and press smoothly to high plank, followed by the second palm.",
      "Lower calmly back down one forearm at a time while keeping hips steady."
    ],
    sets: 3,
    reps: "6–8 alternations",
    restSeconds: 60,
    safetyGuidance: "Keep a wide foot base to stop hips from swinging side to side.",
    easierAlternative: "Elevated Plank Shoulder Tap or Forearm Plank Hold.",
    replacementIds: ["pike-shoulder-tap", "forearm-plank"]
  },
  {
    id: "single-leg-balance-reach",
    name: "Single-Leg Clock Balance Reach",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Ankles, Hips, Proprioceptive Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Stand near a chair/counter on one softly bent leg.",
      "Lightly tap the opposite toe softly forward (12 o'clock), sideways (3 o'clock), and diagonally behind.",
      "Return tall to center cleanly between each gentle tap."
    ],
    sets: 2,
    reps: "5 full rounds per leg",
    restSeconds: 30,
    safetyGuidance: "Hold onto counter edge whenever single-leg balance wobbles.",
    easierAlternative: "Supported Single-Leg Balance Hold.",
    replacementIds: ["single-leg-balance", "tandem-balance"]
  },
  {
    id: "slow-contralateral-dead-bug",
    name: "Extended Slow Contralateral Dead Bug",
    category: "Shoulders and Core",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Deep Transverse Core, Spine Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Lie on your back with lower back lightly anchored to the mat and knees in 90-degree tabletop.",
      "Exhale over 4 full seconds while reaching opposite arm overhead and straightening opposite leg low above floor.",
      "Pause smoothly for 1 breath keeping ribs down, return calmly, and alternate sides."
    ],
    sets: 3,
    reps: "6–8 per side",
    restSeconds: 45,
    safetyGuidance: "Extend leg slightly higher toward ceiling if lower back starts lifting off mat.",
    easierAlternative: "Standard Dead Bug or Supine Heel Taps.",
    replacementIds: ["dead-bug", "heel-taps"]
  },
  {
    id: "squat-to-reach",
    name: "Squat to Overhead Balance Reach",
    category: "Full Body",
    muscleGroupCategory: "Cardio & Movement",
    targetMuscleGroup: "Legs, Shoulders, Upper Back Rhythm",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Stand hip-width apart and sit cleanly into a comfortable bodyweight squat.",
      "Drive upright and extend arms gracefully overhead while rising briefly onto balls of feet.",
      "Lower heels smoothly back into steady squat tempo."
    ],
    sets: 3,
    reps: "10–12 smooth reps",
    restSeconds: 45,
    safetyGuidance: "Keep heels flat overhead if ankle balance feels unsure.",
    easierAlternative: "Chair Squat + Overhead Arm Reach.",
    replacementIds: ["chair-squat", "beginner-aerobic-flow"]
  },
  {
    id: "cardio-boxing-jabs",
    name: "Standing Rhythm Shadow Boxing & Step",
    category: "Full Body",
    muscleGroupCategory: "Cardio & Movement",
    targetMuscleGroup: "Upper Body Cardio, Shoulders, Coordination",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    instructions: [
      "Stand lightly in an athletic staggered bounce with hands held comfortably near cheekbones.",
      "Throw controlled forward air-punches rhythmically paired with gentle light foot steps.",
      "Avoid snapping elbows sharply at full extension."
    ],
    sets: 3,
    reps: "45 seconds comfortable tempo",
    restSeconds: 30,
    safetyGuidance: "Keep punches controlled and conversational; breathe smoothly throughout.",
    easierAlternative: "Rhythmic Step Touches or Marching in Place.",
    replacementIds: ["step-touches", "dance-movement"]
  },
  {
    id: "reverse-lunge-knee-drive",
    name: "Reverse Lunge to Controlled Knee Drive",
    category: "Full Body",
    muscleGroupCategory: "Cardio & Movement",
    targetMuscleGroup: "Glutes, Quads, Core Balance",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Step smoothly backward into a controlled reverse lunge keeping chest proud.",
      "Drive cleanly through front heel to lift the back knee smoothly up into hip-height balance hold.",
      "Pause 1 calm second upright before stepping seamlessly into next rep."
    ],
    sets: 3,
    reps: "8–10 per side",
    restSeconds: 60,
    safetyGuidance: "Touch toes down smoothly before lifting knee if balance feels rushed.",
    easierAlternative: "Static Reverse Lunge or Standing Knee Raise.",
    replacementIds: ["reverse-lunge", "standing-knee-raise"]
  },
  {
    id: "bear-crawl-hold",
    name: "Bear Hover Shoulder & Knee Tap",
    category: "Full Body",
    muscleGroupCategory: "Core & Stability",
    targetMuscleGroup: "Core, Quads, Shoulders, Total Stability",
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Experienced",
    instructions: [
      "Start on all fours with hands under shoulders, knees under hips, toes tucked gently into mat.",
      "Hover both knees just 1–2 inches off the floor while bracing core steadily.",
      "Hold smoothly 15–20 seconds (or perform slow shoulder taps) keeping back flat."
    ],
    sets: 3,
    reps: "20 sec controlled hover",
    restSeconds: 60,
    safetyGuidance: "Keep knees down in Bird-Dog posture anytime wrists or quads fatigue.",
    easierAlternative: "Bird-Dog or Modified Plank.",
    replacementIds: ["bird-dog", "modified-plank"]
  }
]);


