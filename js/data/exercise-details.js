/**
 * AVERO — Extended Exercise Form Details & Metadata
 * By RaynTech
 *
 * Supplies starting position, breathing guidance, common form mistakes,
 * verified YouTube tutorial search links, movement pattern, duration fit,
 * and training environment for every exercise.
 */

import { buildYouTubeSearchUrl } from "../utils/helpers.js";

const ENRICHED_CACHE = new Map();

export const EXERCISE_DETAIL_MAP = Object.freeze({
  "incline-pushup": {
    startingPosition: "Hands placed slightly wider than shoulder width on a stable bench, wall, or sturdy chair; body straight from head to heels.",
    breathingGuidance: "Inhale as you lower your chest toward the surface; exhale smoothly as you press back up.",
    commonMistakes: ["Letting hips sag toward the surface", "Flaring elbows straight out at 90 degrees", "Shrugging shoulders toward the ears"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "standard-pushup": {
    startingPosition: "High plank with palms directly under shoulders, core braced, glutes gently engaged.",
    breathingGuidance: "Inhale smoothly during the controlled descent; exhale as you push through your palms.",
    commonMistakes: ["Sagging lower back mid-set", "Cutting range of motion very shallow", "Cranking chin forward to reach the floor"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "close-grip-pushup": {
    startingPosition: "High plank with hands directly under or slightly inside shoulder width.",
    breathingGuidance: "Inhale on the slow bend at the elbows; exhale evenly as you extend back up.",
    commonMistakes: ["Allowing elbows to flare outward", "Rushing the lowering phase", "Arching the lower back"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "triceps-bench-dip": {
    startingPosition: "Hands gripping the front edge of a sturdy chair or bench behind you, knees comfortably bent or legs extended.",
    breathingGuidance: "Inhale while bending elbows backward; exhale cleanly on the press upward.",
    commonMistakes: ["Sliding hips too far forward away from the chair", "Collapsing shoulders forward at the bottom", "Dropping below shoulder comfort"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "db-floor-press": {
    startingPosition: "Lying flat on your back with knees bent, feet planted, and dumbbells held above your chest with wrists neutral.",
    breathingGuidance: "Inhale as upper arms lower gently until triceps touch the floor; exhale to press up.",
    commonMistakes: ["Bouncing elbows forcefully off the floor", "Letting wrists bend backward", "Flaring elbows high toward the ears"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "band-chest-press": {
    startingPosition: "Standing in a staggered stance with resistance band anchored behind you at chest height.",
    breathingGuidance: "Exhale as you press hands forward cleanly; inhale as you control the return.",
    commonMistakes: ["Leaning torso far forward instead of pressing", "Letting the band snap back quickly"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "home",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "db-triceps-extension": {
    startingPosition: "Seated upright on a supportive bench or chair with core braced and dumbbell held evenly overhead.",
    breathingGuidance: "Inhale while lowering behind your head under control; exhale while extending overhead.",
    commonMistakes: ["Flaring elbows wide to the sides", "Over-arching the lower back", "Using jerky momentum"],
    illustrationKey: "overhead",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 20
  },
  "cable-chest-fly": {
    startingPosition: "Seated upright with back resting against the pad, handles aligned at mid-chest level.",
    breathingGuidance: "Exhale during the forward press; inhale smoothly as elbows return in a comfortable arc.",
    commonMistakes: ["Shrugging shoulders upward", "Extending arms past the back line of the torso", "Locking elbows aggressively"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "gym",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "cable-triceps-pushdown": {
    startingPosition: "Standing tall facing the high cable pulley with elbows pinned gently by your sides.",
    breathingGuidance: "Exhale as forearms extend downward; inhale cleanly as you bend at the elbows.",
    commonMistakes: ["Swinging shoulders forward to move heavy weight", "Letting elbows drift forward away from ribs"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "gym",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "prone-ytw": {
    startingPosition: "Lying face down on a comfortable mat with forehead resting lightly and neck relaxed.",
    breathingGuidance: "Breathe steadily; exhale gently as you lift arms a few inches off the floor.",
    commonMistakes: ["Lifting the chest excessively off the mat", "Rushing through the Y, T, and W holds"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "reverse-snow-angel": {
    startingPosition: "Lying prone with arms overhead, palms facing down, and feet grounded softly.",
    breathingGuidance: "Inhale smoothly to prepare; exhale while sweeping arms slowly toward your hips.",
    commonMistakes: ["Tilting chin upward instead of keeping neck neutral", "Pulling shoulders toward ears"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "doorframe-row": {
    startingPosition: "Standing facing a sturdy table edge or vertical support with feet planted slightly forward and arms straight.",
    breathingGuidance: "Exhale while pulling chest toward the anchor; inhale on the slow lower back.",
    commonMistakes: ["Pulling only with wrists while keeping shoulder blades static", "Dropping hips downward"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "home",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "band-row": {
    startingPosition: "Seated upright on the floor with legs extended and resistance band looped securely around your midfoot.",
    breathingGuidance: "Exhale as you pull elbows cleanly past your ribs; inhale during the controlled release.",
    commonMistakes: ["Slumping upper back forward", "Shrugging shoulders up while pulling"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "home",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "db-bent-row": {
    startingPosition: "Hinged comfortably at the hips with a flat back, knees softly bent, and dumbbells hanging below shoulders.",
    breathingGuidance: "Exhale while rowing dumbbells toward your hips; inhale as arms extend downward.",
    commonMistakes: ["Rounding the lower back", "Jerking torso upright with each rep"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "db-bicep-curl": {
    startingPosition: "Standing tall with feet hip-width apart and dumbbells resting smoothly at your sides.",
    breathingGuidance: "Exhale while curling weights upward; inhale during the steady lowering phase.",
    commonMistakes: ["Swinging lower back to lift the dumbbells", "Letting elbows swing far backward or forward"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "band-bicep-curl": {
    startingPosition: "Standing securely on the center of the resistance band with elbows tucked smoothly by your sides.",
    breathingGuidance: "Exhale on the curl upward; inhale gently while resisting the band downward.",
    commonMistakes: ["Curling wrists inward", "Rushing down without tension"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "home",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "pull-up-assisted": {
    startingPosition: "Gripping an overhead bar slightly wider than shoulders with straight arms and braced core.",
    breathingGuidance: "Exhale smoothly during the pull upward; inhale on the controlled descent.",
    commonMistakes: ["Kicking legs forcefully to generate momentum", "Cutting reps short before lowering arms comfortably"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 6,
    minPlanDuration: 30
  },
  "lat-pulldown": {
    startingPosition: "Seated upright under the thigh pad, gripping the pulldown bar slightly wider than shoulder width.",
    breathingGuidance: "Exhale as you pull the bar smoothly toward your upper chest; inhale as arms extend upward.",
    commonMistakes: ["Leaning excessively far back", "Pulling the bar behind the neck"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "gym",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "brisk-walk": {
    startingPosition: "Standing tall with relaxed shoulders, eyes looking comfortably ahead, natural stride.",
    breathingGuidance: "Maintain rhythmic nasal or relaxed conversational breathing throughout.",
    commonMistakes: ["Overstriding far ahead of your hips", "Keeping arms stiff and locked at the sides"],
    illustrationKey: "mobility",
    movementPattern: "cardio",
    environment: "both",
    estimatedMinutes: 10,
    minPlanDuration: 15,
    isRecovery: true
  },
  "cat-cow-mobility": {
    startingPosition: "On hands and knees in a comfortable tabletop position with wrists under shoulders and knees under hips.",
    breathingGuidance: "Inhale gently as the chest opens and belly lowers (Cow); exhale smoothly as you round the spine (Cat).",
    commonMistakes: ["Moving too quickly without breath coordination", "Forcing extreme neck extension"],
    illustrationKey: "mobility",
    movementPattern: "mobility",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15,
    isRecovery: true
  },
  "thoracic-rotation": {
    startingPosition: "Side-lying with knees bent comfortably to 90 degrees stacked together, arms extended forward.",
    breathingGuidance: "Inhale to prepare; exhale smoothly as your upper arm and chest rotate open across the floor.",
    commonMistakes: ["Allowing the top knee to lift off the floor", "Moving fast instead of breathing into the stretch"],
    illustrationKey: "mobility",
    movementPattern: "mobility",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15,
    isRecovery: true
  },
  "hip-90-90": {
    startingPosition: "Seated on a mat with both legs bent near 90 degrees, hands resting behind for gentle support if needed.",
    breathingGuidance: "Exhale smoothly as you rotate knees softly from side to side; inhale upright at center.",
    commonMistakes: ["Slumping deeply through the lower back", "Forcing knees sharply if hip range feels tight"],
    illustrationKey: "mobility",
    movementPattern: "mobility",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15,
    isRecovery: true
  },
  "bodyweight-squat": {
    startingPosition: "Standing with feet roughly shoulder-width apart, toes turned comfortably outward, chest upright.",
    breathingGuidance: "Inhale as hips sit back and down; exhale strongly as you stand tall.",
    commonMistakes: ["Letting knees cave inward toward each other", "Lifting heels off the floor", "Dropping torso far forward"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "glute-bridge": {
    startingPosition: "Lying on your back with knees bent, feet planted hip-width apart near your glutes.",
    breathingGuidance: "Exhale as you press through heels and lift hips; inhale on the slow return.",
    commonMistakes: ["Hyperextending the lower back at the top", "Pushing through toes instead of midfoot and heels"],
    illustrationKey: "hinge",
    movementPattern: "hinge",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "reverse-lunge": {
    startingPosition: "Standing tall with feet hip-width apart and torso braced lightly.",
    breathingGuidance: "Inhale while stepping one foot smoothly backward and lowering; exhale as you drive forward to stand.",
    commonMistakes: ["Stepping too narrow like a tightrope (wobbly balance)", "Slamming the back knee onto the floor"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "calf-raise": {
    startingPosition: "Standing tall near a wall or chair for light fingertip balance, feet hip-width apart.",
    breathingGuidance: "Exhale while pressing smoothly onto the balls of your feet; inhale on the controlled lower.",
    commonMistakes: ["Bouncing rapidly without pausing at the top", "Rolling weight to the outer edges of ankles"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 3,
    minPlanDuration: 15
  },
  "goblet-squat": {
    startingPosition: "Holding one dumbbell vertically close to your chest with elbows tucked down and feet shoulder-width.",
    breathingGuidance: "Inhale cleanly on the controlled descent; exhale as you drive upright.",
    commonMistakes: ["Allowing the dumbbell to drift away from your chest", "Letting knees collapse inward"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 6,
    minPlanDuration: 20
  },
  "db-rdl": {
    startingPosition: "Standing tall holding dumbbells smoothly in front of your thighs, knees softly unlocked.",
    breathingGuidance: "Inhale as you push hips back until mid-shin feel; exhale while hinging upright.",
    commonMistakes: ["Turning the hinge into a deep knee-bend squat", "Rounding upper/lower back", "Holding weights far from legs"],
    illustrationKey: "hinge",
    movementPattern: "hinge",
    environment: "both",
    estimatedMinutes: 6,
    minPlanDuration: 20
  },
  "leg-press-machine": {
    startingPosition: "Seated cleanly with lower back and hips pressed gently against the pad and feet planted hip-width on the sled.",
    breathingGuidance: "Inhale smoothly while lowering the platform with control; exhale as you press without locking knees.",
    commonMistakes: ["Locking knees straight at full extension", "Allowing hips to curl upward off the seat pad"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "gym",
    estimatedMinutes: 6,
    minPlanDuration: 20
  },
  "pike-shoulder-tap": {
    startingPosition: "High plank with feet slightly wider than hip-width to support anti-rotation balance.",
    breathingGuidance: "Keep smooth rhythmic breathing; exhale softly as one hand taps the opposite shoulder.",
    commonMistakes: ["Twisting hips side-to-side with every tap", "Rushing alternating hands"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "dead-bug": {
    startingPosition: "Lying flat on your back with arms pointing straight up and knees bent directly above hips (90 degrees).",
    breathingGuidance: "Exhale slowly as opposite arm and leg extend outward while pressing lower back softly into the mat.",
    commonMistakes: ["Letting lower back arch sharply off the floor", "Moving too rapidly"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "forearm-plank": {
    startingPosition: "Forearms resting shoulder-width on a mat, elbows under shoulders, torso aligned straight.",
    breathingGuidance: "Maintain steady unhurried breaths instead of holding your breath.",
    commonMistakes: ["Dropping hips toward the floor", "Piking hips high toward the ceiling"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "db-shoulder-press": {
    startingPosition: "Seated upright on a supportive bench with core braced and dumbbells held near shoulder height.",
    breathingGuidance: "Exhale evenly as you press overhead; inhale smoothly on the lower.",
    commonMistakes: ["Arching lower back excessively", "Shrugging shoulders up around neck"],
    illustrationKey: "overhead",
    movementPattern: "overhead",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "band-lateral-raise": {
    startingPosition: "Standing on a light resistance band with soft knees and arms hanging cleanly beside hips.",
    breathingGuidance: "Exhale as arms lift softly to shoulder height; inhale as you control back down.",
    commonMistakes: ["Swinging torso upward", "Lifting far above shoulder height with shrugged traps"],
    illustrationKey: "overhead",
    movementPattern: "overhead",
    environment: "home",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "inchworm-walkout": {
    startingPosition: "Standing tall with feet hip-width apart and soft knees.",
    breathingGuidance: "Inhale to hinge down; breathe steadily while walking hands smoothly out to plank and back.",
    commonMistakes: ["Dropping hips awkwardly in plank", "Rushing steps without posture pause"],
    illustrationKey: "fullbody",
    movementPattern: "fullbody",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "bird-dog": {
    startingPosition: "Tabletop position on hands and knees with neutral spine and gentle core brace.",
    breathingGuidance: "Exhale slowly while extending opposite arm and leg; inhale smoothly on return.",
    commonMistakes: ["Tilting pelvis to lift the leg excessively high", "Losing neck alignment by looking far up"],
    illustrationKey: "core",
    movementPattern: "fullbody",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15,
    isRecovery: true
  },
  "step-back-jack": {
    startingPosition: "Standing comfortably tall in an open space with relaxed arms.",
    breathingGuidance: "Keep smooth rhythmic nasal/mouth breathing matching your step cadence.",
    commonMistakes: ["Stomping heavily with locked knees", "Swinging arms past comfortable shoulder range"],
    illustrationKey: "fullbody",
    movementPattern: "cardio",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "db-thruster": {
    startingPosition: "Standing shoulder-width holding light dumbbells calmly near your shoulders.",
    breathingGuidance: "Inhale on the comfortable squat descent; exhale smoothly while standing and pressing overhead.",
    commonMistakes: ["Forward knee collapse during squat", "Pressing before standing evenly"],
    illustrationKey: "overhead",
    movementPattern: "fullbody",
    environment: "both",
    estimatedMinutes: 6,
    minPlanDuration: 20
  },
  "incline-db-chest-press": {
    startingPosition: "Seated cleanly on a 30-degree incline gym bench holding dumbbells smoothly at upper chest level.",
    breathingGuidance: "Exhale while pressing overhead/upward; inhale during the controlled descent.",
    commonMistakes: ["Over-arching lower back off bench", "Flaring elbows perpendicular to torso"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "gym",
    estimatedMinutes: 6,
    minPlanDuration: 20
  },
  "seated-cable-row": {
    startingPosition: "Seated upright facing the low cable pulley with chest proud and core braced.",
    breathingGuidance: "Exhale while rowing handle smoothly toward lower ribs; inhale during forward return.",
    commonMistakes: ["Swinging torso excessively forward and back", "Shrugging shoulders toward ears"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "gym",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "cable-bicep-curl": {
    startingPosition: "Standing tall facing low pulley cable bar with elbows tucked beside torso.",
    breathingGuidance: "Exhale during the curl; inhale smoothly on extension.",
    commonMistakes: ["Using hip swing momentum", "Letting elbows drift far forward"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "gym",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "seated-leg-curl": {
    startingPosition: "Seated neatly inside leg-curl machine with knee joint aligned smoothly to pivot point.",
    breathingGuidance: "Exhale while curling pad cleanly down; inhale on slow controlled return.",
    commonMistakes: ["Letting weight stack clank between reps", "Lifting hips off seat pad"],
    illustrationKey: "hinge",
    movementPattern: "hinge",
    environment: "gym",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "machine-shoulder-press": {
    startingPosition: "Seated tall inside machine press with handles aligned cleanly beside shoulders.",
    breathingGuidance: "Exhale evenly as arms extend upward; inhale while lowering.",
    commonMistakes: ["Lifting lower back away from backrest", "Locking elbows sharply overhead"],
    illustrationKey: "overhead",
    movementPattern: "overhead",
    environment: "gym",
    estimatedMinutes: 5,
    minPlanDuration: 15
  },
  "cable-face-pull": {
    startingPosition: "Standing in light staggered stance facing chest-high cable rope pulley.",
    breathingGuidance: "Exhale while pulling rope gently toward face height; inhale returning arms.",
    commonMistakes: ["Jutting chin forward toward rope", "Using heavy momentum instead of rear shoulders"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "gym",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "cable-woodchop": {
    startingPosition: "Side-on athletic stance holding cable handle with extended comfortable arms.",
    breathingGuidance: "Exhale cleanly during torso rotation; inhale returning to cable side.",
    commonMistakes: ["Twisting violently with arms only", "Locking knees rigidly"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "gym",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "cable-squat-row": {
    startingPosition: "Facing mid pulley holding handle at arm's length, feet planted shoulder-width.",
    breathingGuidance: "Inhale during the squat descent; exhale smoothly while standing and pulling cable toward ribs.",
    commonMistakes: ["Pulling arms before legs drive up", "Letting cable pull torso onto toes"],
    illustrationKey: "fullbody",
    movementPattern: "fullbody",
    environment: "gym",
    estimatedMinutes: 6,
    minPlanDuration: 20
  },
  "tempo-pushup": {
    startingPosition: "High plank with wrists stacked cleanly beneath shoulders and torso straight.",
    breathingGuidance: "Inhale smoothly through the 3-second lowering phase; exhale evenly pushing back up.",
    commonMistakes: ["Dropping faster than a 3-second count", "Sagging hips before chest reaches floor"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "decline-pushup": {
    startingPosition: "Toes elevated safely on a sturdy step or sofa edge, palms flat on mat.",
    breathingGuidance: "Inhale lowering chest gently toward floor; exhale pushing smoothly back up.",
    commonMistakes: ["Letting lower back arch heavily", "Flaring elbows wide"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "archer-pushup": {
    startingPosition: "Wide-hand high plank with fingers angled slightly outward for wrist comfort.",
    breathingGuidance: "Inhale shifting smoothly toward one bent elbow; exhale returning evenly to center.",
    commonMistakes: ["Twisting torso rapidly toward the floor", "Rushing transition speed"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 30
  },
  "pike-pushup": {
    startingPosition: "Inverted-V plank stance with hips raised smoothly and shoulders stacked strongly.",
    breathingGuidance: "Inhale bending elbows slowly backward; exhale pressing cleanly overhead line.",
    commonMistakes: ["Dropping straight down between thumbs instead of angled triangle", "Rounding upper back aggressively"],
    illustrationKey: "overhead",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "alternating-db-floor-press": {
    startingPosition: "Flat back on mat, knees bent comfortably, holding dumbbells cleanly over chest.",
    breathingGuidance: "Inhale lowering one upper arm safely to floor; exhale pressing back upward smoothly.",
    commonMistakes: ["Twisting torso sideways during single-arm press", "Slamming elbow onto hard floor"],
    illustrationKey: "push",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "single-arm-db-triceps-ext": {
    startingPosition: "Seated tall on sturdy bench with single dumbbell supported vertically overhead.",
    breathingGuidance: "Inhale bending elbow smoothly backward; exhale extending upward cleanly.",
    commonMistakes: ["Arching lower back excessively", "Letting elbow drift far outward"],
    illustrationKey: "overhead",
    movementPattern: "push",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 20
  },
  "band-pull-apart": {
    startingPosition: "Standing tall holding resistance band straight forward at chest height with soft elbows.",
    breathingGuidance: "Exhale pulling band smoothly wide across chest; inhale returning gently forward.",
    commonMistakes: ["Hiking shoulders up toward ears", "Arching back as hands pull apart"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "home",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "hammer-curl": {
    startingPosition: "Standing upright holding dumbbells with neutral thumb-up grip at your sides.",
    breathingGuidance: "Exhale smoothly lifting one dumbbell cleanly toward shoulder; inhale lowering slowly.",
    commonMistakes: ["Swinging hips to lift weights", "Rolling wrists sharply upward"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "prone-swimmer": {
    startingPosition: "Face down comfortably on mat, forehead resting softly or hovering neutral, arms overhead.",
    breathingGuidance: "Exhale gently sweeping arms smoothly backward around sides; inhale returning overhead.",
    commonMistakes: ["Holding breath during slow arc", "Jerking chest far off the floor"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 20
  },
  "single-arm-db-row": {
    startingPosition: "Split stance leaning forward neatly with free hand braced on bench or thigh.",
    breathingGuidance: "Exhale drawing dumbbell gently toward hip crease; inhale on steady lower.",
    commonMistakes: ["Rotating shoulders loudly at top", "Rounding lower back"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "renegade-row-reach": {
    startingPosition: "Wide-stance high plank with hips squared evenly and wrists beneath shoulders.",
    breathingGuidance: "Exhale bracing core while lifting/rowing one elbow smoothly to ribs; inhale replacing hand.",
    commonMistakes: ["Tilting hips cleanly to one side", "Rushing alternating lifts"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 30
  },
  "towel-iso-row": {
    startingPosition: "Hands gripping sturdy row anchor/doorframe towel cleanly, heels grounded safely.",
    breathingGuidance: "Exhale drawing chest calmly forward/upward for 2-second hold; inhale extending.",
    commonMistakes: ["Pulling shoulders up into neck", "Setting feet dangerously on slippery floor"],
    illustrationKey: "pull",
    movementPattern: "pull",
    environment: "home",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "single-leg-glute-bridge": {
    startingPosition: "Back flat on mat, working heel grounded cleanly and free leg held softly upright.",
    breathingGuidance: "Exhale squeezing glute smoothly upward; inhale returning pelvis calmly.",
    commonMistakes: ["Tilting hip toward unsupported side", "Pushing lower back into extreme arch"],
    illustrationKey: "hinge",
    movementPattern: "hinge",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "split-squat": {
    startingPosition: "Wide long split stance, both feet facing straight ahead, chest tall.",
    breathingGuidance: "Inhale descending smoothly toward mat; exhale driving steadily back up.",
    commonMistakes: ["Allowing front knee to cave inward", "Standing on tightrope narrow line"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "pause-bodyweight-squat": {
    startingPosition: "Shoulder-width stance, toes comfortable, weight distributed evenly across midfoot and heel.",
    breathingGuidance: "Inhale calmly down; breathe steadily during the 3-second bottom pause; exhale standing.",
    commonMistakes: ["Collapsing forward at bottom pause", "Lifting heels upward"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "bulgarian-split-squat": {
    startingPosition: "Rear top of foot resting gently on low step/chair behind, torso upright.",
    breathingGuidance: "Inhale descending under steady control; exhale driving through front foot.",
    commonMistakes: ["Placing back bench far too high", "Leaning steeply onto front knee"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 6,
    minPlanDuration: 30
  },
  "single-leg-rdl-reach": {
    startingPosition: "Standing tall near chair rail with standing knee unlocked comfortably.",
    breathingGuidance: "Inhale hinging hips backward seamlessly as free leg extends back; exhale rising.",
    commonMistakes: ["Spinning hips open sideways", "Locking standing knee stiffly"],
    illustrationKey: "hinge",
    movementPattern: "hinge",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "lateral-lunge": {
    startingPosition: "Standing centered cleanly with hip-width posture before taking a sideways step.",
    breathingGuidance: "Inhale sitting hips back onto stepping leg; exhale driving smoothly back upright.",
    commonMistakes: ["Letting stepping knee collapse inward over big toe", "Rounding spine awkwardly"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "single-leg-calf-raise": {
    startingPosition: "Standing on one foot with light fingertip support against wall or chair back.",
    breathingGuidance: "Exhale lifting heel cleanly tall; inhale lowering over calm 2–3 second count.",
    commonMistakes: ["Ankle rolling outward sharply", "Dropping down rapidly without control"],
    illustrationKey: "squat",
    movementPattern: "squat",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 20
  },
  "side-plank-knee": {
    startingPosition: "Side-lying on forearm cleanly stacked below shoulder with knees comfortably bent back.",
    breathingGuidance: "Breathe steadily through raised hip hold; exhale calmly returning hips.",
    commonMistakes: ["Letting ribs sag downward", "Shoulder shrugging up into ear"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "side-plank-full": {
    startingPosition: "Side-lying forearm plank with legs extended cleanly straight and hips lifted tall.",
    breathingGuidance: "Keep slow steady rhythmic breathing without breath-holding during 20–30s hold.",
    commonMistakes: ["Dropping hips forward toward mat", "Tensing neck sideways"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "plank-up-down": {
    startingPosition: "Wide-base forearm plank keeping core engaged and hips squared calmly.",
    breathingGuidance: "Exhale smoothly pressing one palm at a time up; inhale lowering calmly.",
    commonMistakes: ["Twisting torso wildly between arm switches", "Dropping hips downward"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "single-leg-balance-reach": {
    startingPosition: "Balanced softly on one leg beside a sturdy counter with slight knee bend.",
    breathingGuidance: "Steady comfortable breathing during smooth forward, lateral, and diagonal toe taps.",
    commonMistakes: ["Locking standing knee rigidly", "Looking straight down at floor instead of chest upright"],
    illustrationKey: "squat",
    movementPattern: "mobility",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "slow-contralateral-dead-bug": {
    startingPosition: "Flat back on mat with arms stacked vertically over shoulders and shins tabletop.",
    breathingGuidance: "4-second slow exhale extending opposite arm and leg; smooth inhale back cleanly.",
    commonMistakes: ["Lower back peeling off floor", "Extending limbs quickly without breath rhythm"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "squat-to-reach": {
    startingPosition: "Comfortable standing squat stance with palms relaxed in front of chest.",
    breathingGuidance: "Inhale sitting back lightly; exhale smoothly standing and sweeping arms overhead.",
    commonMistakes: ["Over-arching back at overhead reach", "Caving knees inward during squat"],
    illustrationKey: "fullbody",
    movementPattern: "fullbody",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "cardio-boxing-jabs": {
    startingPosition: "Soft staggered athletic stance with chin tucked slightly and fists loosely raised.",
    breathingGuidance: "Quick steady exhales paired rhythmically with alternating comfortable jabs.",
    commonMistakes: ["Snapping elbows hyper-extended aggressively", "Holding breath during flurry"],
    illustrationKey: "cardio",
    movementPattern: "cardio",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 15
  },
  "reverse-lunge-knee-drive": {
    startingPosition: "Tall standing posture with room comfortably clear behind you.",
    breathingGuidance: "Inhale stepping smoothly backward; exhale driving seamlessly up into high-knee hold.",
    commonMistakes: ["Wobbling sideways from narrow stance", "Leaning chest heavily backward on knee lift"],
    illustrationKey: "fullbody",
    movementPattern: "fullbody",
    environment: "both",
    estimatedMinutes: 5,
    minPlanDuration: 20
  },
  "bear-crawl-hold": {
    startingPosition: "Tabletop hands and knees position on mat with toes curled comfortably beneath.",
    breathingGuidance: "Exhale bracing core to lift knees just 1–2 inches; breathe calmly through hold.",
    commonMistakes: ["Lifting hips high above shoulder line", "Letting lower back arch inward"],
    illustrationKey: "core",
    movementPattern: "core",
    environment: "both",
    estimatedMinutes: 4,
    minPlanDuration: 20
  }
});

/**
 * Return concise biomechanical movement explanation per movement pattern.
 */
function getMovementExplanation(pattern, targetMuscleGroup) {
  const explanations = {
    push: `Controlled horizontal or downward pressing pattern emphasizing scapular stability while loading ${targetMuscleGroup}.`,
    pull: `Pulling and shoulder-blade retraction movement focusing on posture support across ${targetMuscleGroup}.`,
    squat: `Knee- and hip-flexion lower-body pattern distributing effort smoothly across ${targetMuscleGroup} while keeping heels grounded.`,
    hinge: `Posterior-chain hip-hinge movement keeping the spine neutral while loading ${targetMuscleGroup}.`,
    core: `Anti-extension or anti-rotation trunk stabilization coordinating breath with ${targetMuscleGroup}.`,
    overhead: `Vertical pressing or raising pattern keeping ribs stacked over hips while training ${targetMuscleGroup}.`,
    mobility: `Gentle, unforced range-of-motion flow pairing steady breathing with comfortable joint movement in ${targetMuscleGroup}.`,
    cardio: `Steady, rhythmic low-impact pacing supporting aerobic consistency across ${targetMuscleGroup}.`,
    fullbody: `Coordinated multi-joint movement combining upper- and lower-body control across ${targetMuscleGroup}.`
  };
  return (
    explanations[pattern] ||
    `Controlled movement focusing on steady tempo and alignment across ${targetMuscleGroup}.`
  );
}

/**
 * Merge a base exercise entry with detailed guidance, form mistakes,
 * illustration metadata, and environment tags.
 * @param {Object} exercise
 * @returns {Object}
 */
export function enrichExerciseRecord(exercise) {
  if (!exercise) return null;
  if (exercise.id && ENRICHED_CACHE.has(exercise.id) && exercise.youtubeSearchUrl) {
    return exercise;
  }
  if (exercise.id && ENRICHED_CACHE.has(exercise.id) && !exercise.sets) {
    return ENRICHED_CACHE.get(exercise.id);
  }
  const extra = EXERCISE_DETAIL_MAP[exercise.id] || {};
  const fallbackPattern = /chest|triceps|push|press/i.test(exercise.category)
    ? "push"
    : /back|biceps|row|pull/i.test(exercise.category)
      ? "pull"
      : /legs|squat|glute/i.test(exercise.category)
        ? "squat"
        : /shoulder|core|plank/i.test(exercise.category)
          ? "core"
          : /walk|recovery|mobility/i.test(exercise.category)
            ? "mobility"
            : "fullbody";

  const movementPattern = extra.movementPattern || exercise.movementPattern || fallbackPattern;
  const reqList = Array.isArray(exercise.requiredEquipment) ? exercise.requiredEquipment : [];
  const derivedGroup =
    exercise.muscleGroupCategory ||
    extra.muscleGroupCategory ||
    (/chest|triceps|back|biceps/i.test(exercise.category)
      ? "Upper Body"
      : /legs/i.test(exercise.category)
        ? "Lower Body"
        : /shoulder|core/i.test(exercise.category)
          ? "Core & Stability"
          : /walk|recovery|stretch|mobility/i.test(exercise.category)
            ? /cat-cow|thoracic|hip|stretch|mobility|neck|shoulder-rolls|arm|chest|childs|calf|ankle/i.test(
                `${exercise.id} ${exercise.category}`
              )
              ? "Stretching & Mobility"
              : "Cardio & Movement"
            : "Cardio & Movement");

  const stretchRoles =
    Array.isArray(exercise.stretchRoles) && exercise.stretchRoles.length > 0
      ? exercise.stretchRoles
      : Array.isArray(extra.stretchRoles) && extra.stretchRoles.length > 0
        ? extra.stretchRoles
        : exercise.id === "cat-cow-mobility" ||
            exercise.id === "thoracic-rotation" ||
            exercise.id === "hip-90-90"
          ? ["warmup", "between", "flexibility"]
          : exercise.category === "Stretching and Mobility"
            ? ["flexibility"]
            : [];

  const enriched = {
    ...exercise,
    muscleGroupCategory: derivedGroup,
    stretchRoles,
    startingPosition:
      extra.startingPosition ||
      exercise.startingPosition ||
      (Array.isArray(exercise.instructions) ? exercise.instructions[0] : "Assume a stable posture with neutral spine."),
    movementExplanation:
      extra.movementExplanation ||
      exercise.movementExplanation ||
      getMovementExplanation(movementPattern, exercise.targetMuscleGroup || "target muscles"),
    breathingGuidance:
      extra.breathingGuidance ||
      exercise.breathingGuidance ||
      "Inhale cleanly during the lowering or preparation phase; exhale smoothly on effort.",
    commonMistakes:
      Array.isArray(extra.commonMistakes) && extra.commonMistakes.length > 0
        ? extra.commonMistakes
        : Array.isArray(exercise.commonMistakes) && exercise.commonMistakes.length > 0
          ? exercise.commonMistakes
          : ["Rushing reps faster than controlled form allows", "Holding your breath through effort"],
    requiredEquipmentLabel: reqList.length > 0 ? reqList.join(", ") : "No equipment",
    youtubeSearchUrl:
      extra.youtubeSearchUrl ||
      exercise.youtubeSearchUrl ||
      buildYouTubeSearchUrl(exercise.name || "exercise"),
    illustrationKey: extra.illustrationKey || exercise.illustrationKey || fallbackPattern,
    movementPattern,
    environment:
      extra.environment ||
      exercise.environment ||
      (exercise.equipmentTier === "Full gym equipment" ? "gym" : "both"),
    estimatedMinutes: Number(extra.estimatedMinutes || exercise.estimatedMinutes) || 5,
    minPlanDuration: Number(extra.minPlanDuration || exercise.minPlanDuration) || 15,
    restSeconds: exercise.restSeconds || 45,
    restGuidance:
      extra.restGuidance ||
      exercise.restGuidance ||
      `Rest ${exercise.restSeconds || 45} seconds between sets while letting breathing settle comfortably.`,
    isRecovery: Boolean(
      extra.isRecovery ??
        exercise.isRecovery ??
        (exercise.category === "Walking and Recovery" ||
          exercise.category === "Stretching and Mobility")
    )
  };

  if (exercise.id && !ENRICHED_CACHE.has(exercise.id)) {
    ENRICHED_CACHE.set(exercise.id, enriched);
  }
  return enriched;
}
