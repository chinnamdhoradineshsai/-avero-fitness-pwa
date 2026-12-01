/**
 * AVERO — Reusable 3D Exercise Character Selection & Anatomical Rig System
 * By RaynTech
 *
 * Centralizes:
 * - Automatic gender -> 3D humanoid character mapping (Male -> male, Female -> female, Prefer not to say -> neutral)
 * - Manual independent character overrides (Male, Female, Neutral)
 * - Shared skeleton animation retargeting across all 105 exercises without duplicating sequences
 * - Distinct anatomical 3D proportions, sportswear, and hair silhouette specs per character
 * - Age-appropriate general safety awareness without using body measurements or gender exercise stereotypes
 */

import { storageService } from "./storage.service.js";

const PROFILE_KEY = "user_profile";

export const GENDER_OPTIONS = Object.freeze([
  "Male",
  "Female",
  "Prefer not to say"
]);

export const AGE_RANGE_OPTIONS = Object.freeze([
  "Prefer not to say",
  "Under 18",
  "18–24",
  "25–34",
  "35–44",
  "45–54",
  "55–64",
  "65+"
]);

export const MODEL_ASSET_MANIFEST = Object.freeze({
  male: Object.freeze({
    id: "male",
    modelUrl: "./assets/models/avero-male.glb",
    creator: "RaynTech (parametric vertex-skinned GLB built with Three.js)",
    license: "CC0-1.0 / MIT",
    attributionRequired: false,
    boneCount: 22,
    rigStandard: "Mixamo-compatible 22-bone humanoid hierarchy"
  }),
  female: Object.freeze({
    id: "female",
    modelUrl: "./assets/models/avero-female.glb",
    creator: "RaynTech (parametric vertex-skinned GLB built with Three.js)",
    license: "CC0-1.0 / MIT",
    attributionRequired: false,
    boneCount: 22,
    rigStandard: "Mixamo-compatible 22-bone humanoid hierarchy"
  }),
  neutral: Object.freeze({
    id: "neutral",
    modelUrl: "./assets/models/avero-neutral.glb",
    creator: "RaynTech (parametric vertex-skinned GLB built with Three.js)",
    license: "CC0-1.0 / MIT",
    attributionRequired: false,
    boneCount: 22,
    rigStandard: "Mixamo-compatible 22-bone humanoid hierarchy"
  })
});

export function getCharacterModelAsset(characterId) {
  const normalized = normalizeCharacterId(characterId);
  return MODEL_ASSET_MANIFEST[normalized] || MODEL_ASSET_MANIFEST.neutral;
}

export const CHARACTER_MODEL_OPTIONS = Object.freeze([
  {
    id: "male",
    label: "Male 3D Humanoid",
    badgeLabel: "3D Male Model",
    description: "Athletic male 3D proportions, performance crew tee, training shorts & short crop hair."
  },
  {
    id: "female",
    label: "Female 3D Humanoid",
    badgeLabel: "3D Female Model",
    description: "Sculpted female 3D proportions, contoured racerback top, high-waisted leggings & athletic ponytail."
  },
  {
    id: "neutral",
    label: "Neutral 3D Humanoid",
    badgeLabel: "3D Neutral Model",
    description: "Balanced gender-neutral 3D studio rig wearing minimalist mock-neck activewear."
  }
]);

const VALID_CHARACTER_IDS = new Set(CHARACTER_MODEL_OPTIONS.map((c) => c.id));

/**
 * Automatically map onboarding/profile gender selection to the matching 3D humanoid rig.
 * Male -> male | Female -> female | Prefer not to say / unset -> neutral
 * @param {string} gender
 * @returns {"male"|"female"|"neutral"}
 */
export function mapGenderToCharacter(gender) {
  if (gender === "Male") return "male";
  if (gender === "Female") return "female";
  return "neutral";
}

/**
 * Resolve normalized character ID from explicit value or profile preference.
 * @param {string} [explicitCharacter]
 * @returns {"male"|"female"|"neutral"}
 */
export function normalizeCharacterId(explicitCharacter) {
  if (typeof explicitCharacter === "string" && VALID_CHARACTER_IDS.has(explicitCharacter)) {
    return explicitCharacter;
  }
  return "neutral";
}

/**
 * Read active 3D character from authenticated/local saved profile automatically.
 * Priority: explicit character override -> saved `preferences.preferredCharacter` -> derived from `profile.gender`.
 * @param {Object|null} [profileRecordOverride]
 * @returns {"male"|"female"|"neutral"}
 */
export function getActiveCharacterId(profileRecordOverride = null) {
  const raw = profileRecordOverride || storageService.get(PROFILE_KEY, null);
  const prefs = raw?.preferences || raw || {};
  const prof = raw?.profile || raw || {};

  if (prefs.characterFollowsGender === false && VALID_CHARACTER_IDS.has(prefs.preferredCharacter)) {
    return prefs.preferredCharacter;
  }

  if (typeof prof.gender === "string" && GENDER_OPTIONS.includes(prof.gender) && prefs.characterFollowsGender !== false) {
    return mapGenderToCharacter(prof.gender);
  }

  if (VALID_CHARACTER_IDS.has(prefs.preferredCharacter)) {
    return prefs.preferredCharacter;
  }

  return mapGenderToCharacter(prof.gender);
}

/**
 * Return user-facing label metadata for a 3D character ID.
 * @param {"male"|"female"|"neutral"} characterId
 */
export function getCharacterMetadata(characterId) {
  const id = normalizeCharacterId(characterId);
  return CHARACTER_MODEL_OPTIONS.find((opt) => opt.id === id) || CHARACTER_MODEL_OPTIONS[2];
}

/**
 * Return anatomical & activewear rig profile for 3D rendering.
 * @param {"male"|"female"|"neutral"} characterId
 */
export function getCharacterRigProfile(characterId) {
  const id = normalizeCharacterId(characterId);
  return CHARACTER_RIG_PROFILES[id] || CHARACTER_RIG_PROFILES.neutral;
}

/**
 * Distinct anatomical rig & activewear specifications shared across every exercise frame.
 * Every rig maps cleanly onto the single shared 15-joint AVERO animation skeleton.
 */
export const CHARACTER_RIG_PROFILES = Object.freeze({
  male: {
    id: "male",
    label: "Male 3D Humanoid",
    badgeLabel: "3D Male Model",
    shoulderScale: 1.18,
    waistHalfWidth: 0.142,
    hipScale: 0.95,
    upperArmRadius: 8.6,
    forearmRadius: 6.7,
    thighRadius: 12.6,
    calfRadius: 9.4,
    shoulderJointRadius: 9.2,
    headRadiusScale: 1.0,
    skinTone: { highlight: "#f0bca0", mid: "#ca8a6b", shadow: "#855039" },
    topOutfit: { highlight: "#3b443e", mid: "#242926", shadow: "#131614" },
    lowerOutfit: { highlight: "#303632", mid: "#1d211f", shadow: "#0f1110" },
    trimColor: "#b7f23b",
    seamColor: "#f5f5f0",
    hairColor: "#251d18",
    hairStyle: "short_crop",
    garmentStyle: "crew_tee_shorts"
  },
  female: {
    id: "female",
    label: "Female 3D Humanoid",
    badgeLabel: "3D Female Model",
    shoulderScale: 0.95,
    waistHalfWidth: 0.102,
    hipScale: 1.09,
    upperArmRadius: 6.5,
    forearmRadius: 5.2,
    thighRadius: 11.4,
    calfRadius: 8.2,
    shoulderJointRadius: 7.4,
    headRadiusScale: 0.96,
    skinTone: { highlight: "#f2bfa4", mid: "#cd8e70", shadow: "#8b563e" },
    topOutfit: { highlight: "#38413a", mid: "#202521", shadow: "#111412" },
    lowerOutfit: { highlight: "#343a35", mid: "#1b1f1c", shadow: "#0e100e" },
    trimColor: "#d2ff65",
    seamColor: "#f5f5f0",
    hairColor: "#2d211b",
    hairStyle: "athletic_ponytail",
    garmentStyle: "racerback_leggings"
  },
  neutral: {
    id: "neutral",
    label: "Neutral 3D Humanoid",
    badgeLabel: "3D Neutral Model",
    shoulderScale: 1.05,
    waistHalfWidth: 0.125,
    hipScale: 1.0,
    upperArmRadius: 7.4,
    forearmRadius: 5.9,
    thighRadius: 11.9,
    calfRadius: 8.8,
    shoulderJointRadius: 8.2,
    headRadiusScale: 0.98,
    skinTone: { highlight: "#edb89c", mid: "#c7896b", shadow: "#84523b" },
    topOutfit: { highlight: "#444c44", mid: "#292e29", shadow: "#161916" },
    lowerOutfit: { highlight: "#394039", mid: "#212521", shadow: "#121412" },
    trimColor: "#b7f23b",
    seamColor: "#d7dcd5",
    hairColor: "#2f2925",
    hairStyle: "studio_sculpted",
    garmentStyle: "mock_neck_track"
  }
});

/**
 * Shared-animation skeleton retargeter.
 * Preserves identical exercise technique, spine/limb angles, foot placement, and support alignment
 * while applying authentic character-specific shoulder/hip/limb anatomical proportions.
 * @param {Record<string, [number, number, number]>} pose
 * @param {"male"|"female"|"neutral"} characterId
 */
export function retargetPoseForCharacter(pose, characterId) {
  if (!pose || typeof pose !== "object") return pose;
  const rig = CHARACTER_RIG_PROFILES[normalizeCharacterId(characterId)];
  const out = {};
  for (const [k, pt] of Object.entries(pose)) {
    out[k] = Array.isArray(pt) ? [pt[0], pt[1], pt[2]] : pt;
  }

  const centerX = out.pelvis ? out.pelvis[0] : 0;

  if (out.shoulderL && out.shoulderR) {
    const shMidX = (out.shoulderL[0] + out.shoulderR[0]) * 0.5;
    out.shoulderL[0] = shMidX + (out.shoulderL[0] - shMidX) * rig.shoulderScale;
    out.shoulderR[0] = shMidX + (out.shoulderR[0] - shMidX) * rig.shoulderScale;
  }

  if (out.elbowL && out.elbowR && out.shoulderL && out.shoulderR) {
    const shDeltaScale = (rig.shoulderScale - 1) * 0.45;
    out.elbowL[0] = out.elbowL[0] + (out.elbowL[0] - centerX) * shDeltaScale;
    out.elbowR[0] = out.elbowR[0] + (out.elbowR[0] - centerX) * shDeltaScale;
  }

  if (out.hipL && out.hipR) {
    const hipMidX = (out.hipL[0] + out.hipR[0]) * 0.5;
    out.hipL[0] = hipMidX + (out.hipL[0] - hipMidX) * rig.hipScale;
    out.hipR[0] = hipMidX + (out.hipR[0] - hipMidX) * rig.hipScale;
  }

  return out;
}

/**
 * General non-restrictive age-awareness safety note (no assumptions about ability).
 * Keeps youth recommendations age-appropriate and mature groups mindful of comfortable warm-ups.
 * @param {string} ageRange
 * @returns {{ showBanner: boolean, title: string, message: string, avoidHeavyBarbellTargets: boolean }}
 */
export function getAgeSafetyGuidance(ageRange) {
  if (ageRange === "Under 18") {
    return {
      showBanner: true,
      title: "Youth-Appropriate Activity Guidance",
      message:
        "Focus on learning comfortable bodyweight form, playful movement, balance, and adequate rest. Avoid maximal heavy adult barbell loading targets and involve a parent, guardian, or coach when trying new routines.",
      avoidHeavyBarbellTargets: true
    };
  }
  if (ageRange === "55–64" || ageRange === "65+") {
    return {
      showBanner: true,
      title: "Comfortable Pacing & Joint Care",
      message:
        "Take an unhurried warm-up, keep chair or wall support handy whenever helpful for balance, and move cleanly within comfortable joint ranges.",
      avoidHeavyBarbellTargets: false
    };
  }
  return {
    showBanner: false,
    title: "",
    message: "",
    avoidHeavyBarbellTargets: false
  };
}

/**
 * Broadcast active 3D character update so mounted views can react cleanly.
 * @param {"male"|"female"|"neutral"} characterId
 */
export function notifyCharacterChanged(characterId) {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
    window.dispatchEvent(
      new CustomEvent("avero:character-changed", {
        detail: { character: normalizeCharacterId(characterId) }
      })
    );
  }
}
