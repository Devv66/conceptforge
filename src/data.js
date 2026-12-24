"use strict";
/*
 * ConceptForge content bank.
 * Every wrong option carries a misconception tag and, where the error
 * usually comes from an earlier topic, the prerequisite concept that
 * is most likely missing. Diagnosis is rule based; no model guesses.
 */

const CONCEPTS = [
  {
    id: "atomic-structure",
    title: "Atomic structure",
    area: "Physics foundations",
    prereqs: [],
    lesson: {
      summary: "An atom has a dense nucleus of protons and neutrons, with electrons in shells around it. The number of protons (atomic number, Z) decides which element it is and strongly affects how it absorbs X-rays.",
      points: [
        "Protons decide the element. Electrons decide chemistry and ionisation.",
        "Inner-shell electrons are bound tightly; removing one needs a high-energy photon.",
        "High-Z materials such as bone, iodine and lead absorb far more X-rays than soft tissue."
      ],
      check: "Why does bone look white on a radiograph while muscle looks grey?"
    }
  },
  {
    id: "radiation-basics",
    title: "Ionising radiation basics",
    area: "Physics foundations",
    prereqs: ["atomic-structure"],
    lesson: {
      summary: "X-rays are electromagnetic photons. A photon can ionise an atom by ejecting an electron. Photon energy rises with frequency; beam quantity is how many photons there are, beam quality is how penetrating they are.",
      points: [
        "Quantity and quality are different things and are controlled separately.",
        "Higher photon energy means more penetration, not automatically more photons.",
        "Ionisation is the event that both makes the image and creates radiation risk."
      ],
      check: "If a beam has twice as many photons of the same energy, what changed: quantity or quality?"
    }
  },
  {
    id: "attenuation",
    title: "Attenuation and contrast",
    area: "Image formation",
    prereqs: ["radiation-basics", "atomic-structure"],
    lesson: {
      summary: "Attenuation is the reduction of the beam as it passes through matter, by absorption and scatter. Differences in attenuation between tissues create image contrast. Photoelectric absorption rises sharply with atomic number and falls as photon energy rises.",
      points: [
        "Dense, high-Z tissue attenuates more and appears whiter.",
        "Raising kVp makes tissues attenuate more alike, so contrast falls.",
        "Air attenuates almost nothing and appears black."
      ],
      check: "Why does a chest image lose contrast when kVp is pushed too high?"
    }
  },
  {
    id: "exposure-factors",
    title: "Exposure factors: kVp and mAs",
    area: "Technique",
    prereqs: ["radiation-basics"],
    lesson: {
      summary: "kVp sets the maximum photon energy and therefore penetration and contrast. mAs sets how many photons are produced and therefore image brightness or density and patient dose. They are not interchangeable.",
      points: [
        "kVp: penetration and contrast. A small kVp change has a large effect.",
        "mAs: photon quantity, brightness and dose, in direct proportion.",
        "Doubling mAs doubles dose; it does not fix a beam that cannot penetrate."
      ],
      check: "An image is too pale but contrast looks right. Which factor do you change first?"
    }
  },
  {
    id: "inverse-square",
    title: "Inverse square law",
    area: "Physics foundations",
    prereqs: ["radiation-basics"],
    lesson: {
      summary: "Radiation intensity falls with the square of distance. Double the distance and intensity becomes one quarter. Halve the distance and intensity becomes four times greater. The same law governs dose to staff and exposure at the detector.",
      points: [
        "Distance change is squared, never linear.",
        "Stepping back is the cheapest radiation protection there is.",
        "Changing source-to-image distance changes exposure unless mAs compensates."
      ],
      check: "You move from 1 m to 2 m from the source. What fraction of the dose remains?"
    }
  },
  {
    id: "scatter-control",
    title: "Scatter and grids",
    area: "Image formation",
    prereqs: ["attenuation", "exposure-factors"],
    lesson: {
      summary: "Compton scatter sends photons in new directions. Scattered photons reaching the detector add fog and destroy contrast. Collimation reduces the volume irradiated and therefore scatter. A grid absorbs scatter arriving at an angle, but a misaligned grid also absorbs the primary beam, called grid cut-off.",
      points: [
        "Larger field size and thicker body parts produce more scatter.",
        "Collimate tightly first; it cuts scatter and dose together.",
        "Grids improve contrast but demand more exposure and correct alignment."
      ],
      check: "Why does opening the collimators wider make the image greyer?"
    }
  },
  {
    id: "image-geometry",
    title: "Image geometry and magnification",
    area: "Image formation",
    prereqs: ["inverse-square"],
    lesson: {
      summary: "Magnification equals source-to-image distance divided by source-to-object distance. Moving the object away from the detector increases magnification. Moving the source further away reduces magnification but also reduces intensity by the inverse square law.",
      points: [
        "Object close to detector: size is truer.",
        "Object far from detector: image is magnified.",
        "Longer source distance: less magnification, more mAs needed."
      ],
      check: "Why does the heart look bigger on an AP chest than on a PA chest?"
    }
  },
  {
    id: "sharpness",
    title: "Sharpness and penumbra",
    area: "Image formation",
    prereqs: ["image-geometry"],
    lesson: {
      summary: "The focal spot is not a point, so every edge has a blurred border called penumbra. A smaller focal spot, a longer source distance and a shorter object-to-detector distance all reduce penumbra and sharpen the image. Patient motion blurs everything regardless of equipment.",
      points: [
        "Small focal spot: sharper, but limits tube output.",
        "Object near detector: sharper and less magnified.",
        "Motion unsharpness cannot be fixed by exposure factors."
      ],
      check: "Which three changes reduce penumbra?"
    }
  },
  {
    id: "radiation-protection",
    title: "Radiation protection and ALARA",
    area: "Safety",
    prereqs: ["inverse-square", "scatter-control"],
    lesson: {
      summary: "ALARA means keeping dose as low as reasonably achievable. The three practical tools are time, distance and shielding. Every exposure must be justified, and the dose to the patient and staff is optimised, not merely minimised at the cost of a useless image.",
      points: [
        "Distance works by the inverse square law and costs nothing.",
        "Collimation protects the patient and improves the image at once.",
        "A repeat exposure doubles dose, so getting it right first time is protection."
      ],
      check: "Name the three ALARA tools and give one action for each."
    }
  },
  {
    id: "anatomy-planes",
    title: "Anatomical planes and terms",
    area: "Anatomy",
    prereqs: [],
    lesson: {
      summary: "The sagittal plane divides left from right, the coronal plane divides front from back, and the transverse plane divides top from bottom. Medial means towards the midline, lateral away from it. Proximal and distal describe distance from the trunk or point of origin.",
      points: [
        "Sagittal: left and right. Coronal: front and back. Transverse: top and bottom.",
        "Medial and lateral are always relative to the midline.",
        "The anatomical position is the reference for every directional term."
      ],
      check: "A structure nearer the midline than another is described as what?"
    }
  },
  {
    id: "projections",
    title: "Projections and positioning",
    area: "Technique",
    prereqs: ["anatomy-planes", "image-geometry"],
    lesson: {
      summary: "A projection is named by the path of the beam through the body. In a PA chest the beam enters the back and exits the front, placing the heart close to the detector so it is magnified less. Positioning errors rotate anatomy and can hide or mimic pathology.",
      points: [
        "PA: beam back to front, heart near detector, truer heart size.",
        "AP: beam front to back, heart magnified, used when the patient cannot stand.",
        "Rotation is judged by symmetry of paired structures."
      ],
      check: "Why is PA preferred for a routine chest radiograph?"
    }
  },
  {
    id: "digital-image",
    title: "Digital image basics",
    area: "Image formation",
    prereqs: ["exposure-factors"],
    lesson: {
      summary: "A digital image is a matrix of pixels. More, smaller pixels give better spatial resolution. Bit depth decides how many grey levels each pixel can hold, which is contrast resolution. Post-processing can rescale brightness, but it cannot recover information that was never captured or was clipped by overexposure.",
      points: [
        "Matrix and pixel size govern spatial resolution.",
        "Bit depth governs grey levels, not sharpness.",
        "Windowing changes display, not the underlying data."
      ],
      check: "An image looks sharp but flat grey. Is that a spatial or contrast resolution problem?"
    }
  }
];

const MISCONCEPTIONS = {
  "quantity-quality-swap": {
    title: "Confusing beam quantity with beam quality",
    explanation: "mAs changes how many photons there are. kVp changes how penetrating they are. Swapping them leads to wrong technique changes."
  },
  "linear-distance": {
    title: "Treating distance as linear",
    explanation: "Intensity follows the inverse square law. Doubling distance quarters intensity; it does not halve it."
  },
  "density-equals-contrast": {
    title: "Confusing brightness with contrast",
    explanation: "Brightness is overall darkness or lightness. Contrast is the difference between neighbouring structures. One can be right while the other is wrong."
  },
  "more-is-always-better": {
    title: "Assuming more exposure always improves the image",
    explanation: "Extra exposure adds dose and can clip information. It cannot fix poor penetration, scatter, motion or positioning."
  },
  "scatter-helps": {
    title: "Thinking scatter contributes useful image detail",
    explanation: "Scatter reaching the detector carries no positional information. It adds fog and reduces contrast."
  },
  "grid-magic": {
    title: "Treating the grid as a cure-all",
    explanation: "A grid absorbs scatter but also absorbs primary beam when misaligned, and it requires more exposure. Collimation comes first."
  },
  "magnification-reversed": {
    title: "Reversing what causes magnification",
    explanation: "Magnification grows as the object moves away from the detector, and shrinks as the source moves further away."
  },
  "focal-spot-reversed": {
    title: "Reversing focal spot and sharpness",
    explanation: "A smaller focal spot gives a sharper edge. A larger focal spot gives more penumbra, though it allows higher tube output."
  },
  "shielding-only": {
    title: "Reducing protection to shielding alone",
    explanation: "Time and distance usually matter more than aprons. Justification and avoiding repeats protect the patient most."
  },
  "plane-swap": {
    title: "Swapping anatomical planes",
    explanation: "Sagittal divides left from right, coronal divides front from back, transverse divides top from bottom."
  },
  "projection-naming": {
    title: "Naming the projection by detector position",
    explanation: "Projections are named by the direction the beam travels through the body, entry to exit."
  },
  "pixel-grey-swap": {
    title: "Confusing spatial with contrast resolution",
    explanation: "Pixel size governs detail. Bit depth governs grey levels. They fail in different ways."
  },
  "z-irrelevant": {
    title: "Ignoring atomic number in absorption",
    explanation: "Photoelectric absorption depends strongly on atomic number, which is why bone and contrast media stand out."
  },
  "processing-fixes-all": {
    title: "Believing post-processing can recover lost data",
    explanation: "Windowing rescales what was captured. Clipped or missing information stays missing."
  }
};

function q(id, concept, prompt, options) {
  return { id, concept, prompt, options };
}
function right(text, why) {
  return { text, correct: true, why };
}
function wrong(text, misconception, gap, why) {
  return { text, correct: false, misconception, gap: gap || null, why };
}

const DIAGNOSTIC = [
  q("d01", "exposure-factors",
    "A radiograph is too pale overall, but the contrast between bone and soft tissue looks correct. What is the best first change?",
    [
      right("Increase mAs", "Brightness is a photon quantity problem, and mAs controls quantity."),
      wrong("Increase kVp", "quantity-quality-swap", "radiation-basics", "kVp changes penetration and contrast, which are already correct here."),
      wrong("Increase both kVp and mAs a lot", "more-is-always-better", "radiation-protection", "Changing everything adds dose and destroys the information about what was wrong."),
      wrong("Decrease mAs", "density-equals-contrast", "attenuation", "Fewer photons would make a pale image paler still.")
    ]),
  q("d02", "inverse-square",
    "You step back from 1 metre to 2 metres from the X-ray source during an exposure. Your dose becomes:",
    [
      wrong("Half of what it was", "linear-distance", "radiation-basics", "Distance is squared in the law, so the fall is faster than linear."),
      right("One quarter of what it was", "Intensity follows 1 divided by distance squared: 1/4 at double distance."),
      wrong("The same, distance does not affect dose", "linear-distance", "radiation-basics", "Distance is one of the strongest protection tools precisely because of this law."),
      wrong("One eighth of what it was", "linear-distance", "radiation-basics", "That would be a cube law. Radiation intensity follows a square law.")
    ]),
  q("d03", "attenuation",
    "Why does cortical bone appear much whiter than muscle on a radiograph?",
    [
      wrong("Bone is thicker than muscle in every projection", "z-irrelevant", "atomic-structure", "Thickness matters, but the decisive difference is composition."),
      right("Bone has higher atomic number and density, so it attenuates far more", "Photoelectric absorption rises sharply with atomic number."),
      wrong("Bone emits its own radiation when exposed", "z-irrelevant", "radiation-basics", "Bone absorbs more of the beam; it does not emit the image."),
      wrong("Muscle lets the beam through because it is alive", "z-irrelevant", "atomic-structure", "Living or not is irrelevant. Composition and density decide attenuation.")
    ]),
  q("d04", "scatter-control",
    "A large abdomen image looks foggy and low in contrast. Which action reduces scatter most directly?",
    [
      wrong("Increase mAs so the image is brighter", "more-is-always-better", "exposure-factors", "Brightness is not contrast. More photons means more scatter too."),
      wrong("Remove the grid", "grid-magic", "attenuation", "The grid is absorbing scatter. Removing it makes fog worse."),
      right("Collimate tightly to the area of interest", "Less tissue irradiated means less scatter produced, and less patient dose."),
      wrong("Increase kVp as high as possible", "density-equals-contrast", "attenuation", "Higher kVp increases scatter and reduces subject contrast.")
    ]),
  q("d05", "image-geometry",
    "An object is moved further away from the detector, with everything else unchanged. Its image will be:",
    [
      wrong("Smaller and sharper", "magnification-reversed", "inverse-square", "Moving away from the detector does the opposite."),
      right("Larger and less sharp", "Magnification and penumbra both increase with object-to-detector distance."),
      wrong("The same size, only brighter", "magnification-reversed", "exposure-factors", "Geometry changes size and sharpness, not just brightness."),
      wrong("Larger and sharper", "focal-spot-reversed", "sharpness", "Magnification rises, but edge blur rises with it.")
    ]),
  q("d06", "radiation-protection",
    "Which set correctly lists the three practical ALARA tools?",
    [
      wrong("Shielding, shielding and shielding", "shielding-only", "inverse-square", "Aprons help, but time and distance usually dominate."),
      right("Time, distance and shielding", "Shorter exposure, more distance, and shielding where appropriate."),
      wrong("kVp, mAs and focal spot", "quantity-quality-swap", "exposure-factors", "Those are technique factors, not the protection framework."),
      wrong("Collimation, grids and windowing", "processing-fixes-all", "digital-image", "Collimation helps, but this list misses time and distance entirely.")
    ]),
  q("d07", "anatomy-planes",
    "The coronal plane divides the body into:",
    [
      wrong("Left and right parts", "plane-swap", null, "That is the sagittal plane."),
      right("Front and back parts", "Coronal, also called frontal, separates anterior from posterior."),
      wrong("Top and bottom parts", "plane-swap", null, "That is the transverse plane."),
      wrong("Medial and lateral parts", "plane-swap", null, "Medial and lateral are directions relative to the midline, not a plane division.")
    ]),
  q("d08", "projections",
    "In a PA chest radiograph, why does the heart appear closer to its true size than in an AP chest?",
    [
      wrong("PA uses a lower kVp, which shrinks the heart shadow", "quantity-quality-swap", "exposure-factors", "kVp does not change geometric magnification."),
      right("The heart lies closer to the detector in PA, so magnification is less", "Object-to-detector distance is the key geometric factor."),
      wrong("PA is named after the detector being in front, which compresses the image", "projection-naming", "anatomy-planes", "Projections are named by beam direction, and naming does not change geometry."),
      wrong("The patient breathes differently in PA", "magnification-reversed", "image-geometry", "Inspiration matters for lung volume, not for heart magnification.")
    ]),
  q("d09", "digital-image",
    "An image shows fine detail clearly but everything is a similar flat grey. The limiting factor is most likely:",
    [
      wrong("Spatial resolution", "pixel-grey-swap", null, "Fine detail is visible, so spatial resolution is doing its job."),
      right("Contrast resolution, the number of distinguishable grey levels", "Bit depth and subject contrast govern grey-level separation."),
      wrong("Focal spot size", "focal-spot-reversed", "sharpness", "Focal spot affects edge sharpness, not grey-level separation."),
      wrong("Patient motion", "more-is-always-better", "sharpness", "Motion blurs detail. Here detail is present but greys are not separated.")
    ]),
  q("d10", "sharpness",
    "To reduce penumbra at the edge of a structure, you should:",
    [
      wrong("Use a larger focal spot", "focal-spot-reversed", "image-geometry", "A larger focal spot widens the blurred edge."),
      right("Use a smaller focal spot and keep the object close to the detector", "Both changes shrink the geometric unsharpness."),
      wrong("Increase mAs", "more-is-always-better", "exposure-factors", "More photons do not sharpen an edge."),
      wrong("Open the collimators wider", "scatter-helps", "scatter-control", "Wider collimation adds scatter fog, which reduces apparent sharpness.")
    ]),
  q("d11", "radiation-basics",
    "Increasing kVp, with mAs unchanged, mainly changes the beam by:",
    [
      wrong("Producing more photons of the same energy", "quantity-quality-swap", "atomic-structure", "That describes an mAs increase."),
      right("Increasing photon energy and penetration", "kVp sets maximum photon energy, which is beam quality."),
      wrong("Making photons travel faster", "quantity-quality-swap", null, "Photons always travel at light speed. Their energy changes."),
      wrong("Reducing patient dose to zero", "shielding-only", "radiation-protection", "Dose changes with technique, but it never becomes zero during an exposure.")
    ]),
  q("d12", "atomic-structure",
    "Iodinated contrast medium shows up brightly in blood vessels mainly because iodine:",
    [
      wrong("Is radioactive and emits X-rays", "z-irrelevant", "radiation-basics", "Contrast iodine is not radioactive. It absorbs strongly."),
      right("Has a high atomic number, so it absorbs X-rays strongly", "High Z means strong photoelectric absorption."),
      wrong("Is thicker than blood in the vessel", "z-irrelevant", null, "The vessel diameter is unchanged. Composition changes."),
      wrong("Blocks the detector electronically", "processing-fixes-all", "digital-image", "The effect is physical absorption in the patient, not electronics.")
    ])
];

const RETEST = [
  q("r01", "exposure-factors",
    "An image has good brightness but bone and soft tissue look too similar in grey. Which change improves contrast?",
    [
      right("Reduce kVp and increase mAs to keep brightness", "Lower kVp restores subject contrast; mAs compensates brightness."),
      wrong("Increase mAs only", "density-equals-contrast", "attenuation", "That changes brightness, not the grey difference between tissues."),
      wrong("Increase kVp further", "quantity-quality-swap", "attenuation", "Higher kVp makes tissues attenuate more alike."),
      wrong("Window the image harder and accept it", "processing-fixes-all", "digital-image", "Display changes cannot create subject contrast that was not captured.")
    ]),
  q("r02", "inverse-square",
    "Source-to-image distance is doubled and mAs is unchanged. Exposure at the detector becomes:",
    [
      wrong("Half", "linear-distance", "radiation-basics", "The square law gives a quarter, not a half."),
      right("One quarter, so mAs must rise about fourfold to compensate", "Compensating mAs follows the same square relationship."),
      wrong("Unchanged, the detector compensates automatically", "processing-fixes-all", "digital-image", "Processing rescales display; the captured signal still fell."),
      wrong("Double", "linear-distance", null, "Greater distance means less intensity, never more.")
    ]),
  q("r03", "attenuation",
    "As kVp rises well above what is needed, subject contrast falls mainly because:",
    [
      right("Tissues attenuate more similarly at higher photon energies", "Photoelectric differences between tissues shrink as energy rises."),
      wrong("The detector stops working at high kVp", "processing-fixes-all", "digital-image", "Detectors record the beam; the contrast loss happens in the patient."),
      wrong("Bone starts emitting radiation", "z-irrelevant", "radiation-basics", "Absorption differences change; nothing is emitted."),
      wrong("Scatter disappears completely", "scatter-helps", "scatter-control", "Scatter generally increases with kVp and field size.")
    ]),
  q("r04", "scatter-control",
    "A grid is slightly misaligned and one side of the image is pale. This is called:",
    [
      wrong("Quantum mottle", "more-is-always-better", "exposure-factors", "Mottle is noise from too few photons, evenly spread."),
      right("Grid cut-off, the grid absorbing primary beam", "Misalignment makes grid strips absorb useful photons."),
      wrong("Penumbra", "focal-spot-reversed", "sharpness", "Penumbra is edge blur from focal spot geometry."),
      wrong("Magnification", "magnification-reversed", "image-geometry", "Size change is a geometry effect, not a pale band.")
    ]),
  q("r05", "image-geometry",
    "To reduce magnification of a structure, the best geometric change is:",
    [
      right("Move the structure closer to the detector", "Shorter object-to-detector distance means truer size."),
      wrong("Move the structure further from the detector", "magnification-reversed", "inverse-square", "That increases magnification."),
      wrong("Increase mAs", "more-is-always-better", "exposure-factors", "Exposure does not change geometric size."),
      wrong("Use a larger focal spot", "focal-spot-reversed", "sharpness", "Focal spot changes blur, not magnification ratio.")
    ]),
  q("r06", "radiation-protection",
    "A repeat exposure is needed because the first image was rotated. From a protection view, the repeat:",
    [
      wrong("Does not matter, dose is only about aprons", "shielding-only", "inverse-square", "Patient dose doubled. Positioning care is protection."),
      right("Roughly doubles patient dose, so positioning checks prevent harm", "Avoiding repeats is one of the largest dose savers."),
      wrong("Reduces dose because the second image is better", "more-is-always-better", null, "A better image does not refund the first exposure."),
      wrong("Only matters for staff, not the patient", "shielding-only", "scatter-control", "The patient receives the primary beam both times.")
    ]),
  q("r07", "anatomy-planes",
    "A structure closer to the midline than another structure is described as:",
    [
      wrong("Lateral", "plane-swap", null, "Lateral means further from the midline."),
      right("Medial", "Medial means towards the midline."),
      wrong("Proximal", "plane-swap", null, "Proximal describes distance from the trunk or origin, mainly in limbs."),
      wrong("Superior", "plane-swap", null, "Superior means above, towards the head.")
    ]),
  q("r08", "projections",
    "A projection where the beam enters the front of the body and exits the back is:",
    [
      wrong("PA", "projection-naming", "anatomy-planes", "PA enters the back and exits the front."),
      right("AP", "Named by beam path: anterior entry, posterior exit."),
      wrong("Lateral", "plane-swap", "anatomy-planes", "Lateral means the beam passes side to side."),
      wrong("Oblique", "projection-naming", null, "Oblique means the body or beam is angled between standard positions.")
    ]),
  q("r09", "digital-image",
    "Increasing bit depth from 8 to 12 bits mainly improves:",
    [
      wrong("Spatial resolution", "pixel-grey-swap", null, "Pixel size, not bit depth, governs detail."),
      right("The number of grey levels that can be recorded", "2 to the power of 12 is 4096 levels, versus 256 at 8 bits."),
      wrong("Focal spot sharpness", "focal-spot-reversed", "sharpness", "Sharpness is set by geometry and detector element size."),
      wrong("Patient dose", "shielding-only", "radiation-protection", "Bit depth is a recording property, not an exposure factor.")
    ]),
  q("r10", "sharpness",
    "A hand radiograph is blurred everywhere despite correct exposure. The most likely cause is:",
    [
      right("Patient motion during the exposure", "Motion blurs all structures regardless of technique factors."),
      wrong("kVp too low", "quantity-quality-swap", "exposure-factors", "Low kVp affects penetration and contrast, not uniform blur."),
      wrong("Grid cut-off", "grid-magic", "scatter-control", "Cut-off causes pale bands, not overall blur."),
      wrong("Too much collimation", "scatter-helps", "scatter-control", "Tight collimation improves contrast and does not blur.")
    ]),
  q("r11", "radiation-basics",
    "Doubling mAs with kVp unchanged will:",
    [
      wrong("Double photon energy", "quantity-quality-swap", "atomic-structure", "Photon energy is set by kVp."),
      right("Roughly double photon quantity, brightness and dose", "mAs is directly proportional to quantity produced."),
      wrong("Halve scatter", "scatter-helps", "scatter-control", "More photons generally means more scatter produced."),
      wrong("Improve spatial resolution", "pixel-grey-swap", "digital-image", "Resolution is governed by geometry and detector, not mAs.")
    ]),
  q("r12", "atomic-structure",
    "Lead aprons protect well mainly because lead has:",
    [
      wrong("A low atomic number", "z-irrelevant", null, "Lead is element 82, a very high atomic number."),
      right("A high atomic number and high density, so it absorbs strongly", "The same physics that makes bone and iodine stand out."),
      wrong("Magnetic properties that deflect X-rays", "z-irrelevant", "radiation-basics", "Photons are uncharged and are not deflected by magnets here."),
      wrong("A cooling effect on the beam", "quantity-quality-swap", null, "Absorption, not cooling, is the mechanism.")
    ])
];

const SAMPLE_ANSWERS = {
  // A clearly labelled sample student, used only for demonstration.
  d01: 1, d02: 0, d03: 1, d04: 0, d05: 0, d06: 1,
  d07: 0, d08: 2, d09: 0, d10: 1, d11: 0, d12: 1
};

const api = { CONCEPTS, MISCONCEPTIONS, DIAGNOSTIC, RETEST, SAMPLE_ANSWERS };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.ConceptForgeData = api;
