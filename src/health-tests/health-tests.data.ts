/**
 * Illustrative health testing catalog for the Longevita Health Test Explorer.
 * Separated from UI components so it can be replaced seamlessly by NestJS API responses.
 *
 * NOTE: Biomarker lists and placeholder pricing are strictly illustrative
 * for frontend discovery and do not represent validated diagnostic claims or final clinical pricing.
 */

export const HEALTH_CATEGORIES = [
  {
    id: 'heart-health',
    name: 'Heart Health',
    tagline: 'Lipids, vascular balance & cardiovascular risk context',
  },
  {
    id: 'brain-health',
    name: 'Brain Health',
    tagline: 'Neuro-metabolic, cognitive & cellular support markers',
  },
  {
    id: 'metabolic-health',
    name: 'Metabolic Health',
    tagline: 'Glycemic regulation, insulin sensitivity & energy pathways',
  },
  {
    id: 'hormonal-health',
    name: 'Hormonal Health',
    tagline: 'Endocrine balance, vitality & adrenal signaling',
  },
  {
    id: 'thyroid-health',
    name: 'Thyroid Health',
    tagline: 'Comprehensive thyroid hormone synthesis & conversion',
  },
  {
    id: 'immune-regulation',
    name: 'Immune Regulation',
    tagline: 'Inflammatory tone & cellular defense readiness',
  },
  {
    id: 'gut-health',
    name: 'Gut Health',
    tagline: 'Digestive integrity, microbiome balance & absorption',
  },
  {
    id: 'liver-health',
    name: 'Liver Health',
    tagline: 'Hepatic enzyme activity, bile flow & detoxification pathways',
  },
  {
    id: 'kidney-health',
    name: 'Kidney Health',
    tagline: 'Filtration efficiency, hydration & electrolyte equilibrium',
  },
  {
    id: 'nutritional-health',
    name: 'Nutritional Health',
    tagline: 'Essential micronutrients, vitamins & mineral reserves',
  },
  {
    id: 'male-health',
    name: 'Male Health',
    tagline: 'Androgen balance, prostate screening & recovery markers',
  },
  {
    id: 'female-health',
    name: 'Female Health',
    tagline: 'Cycle harmony, ovarian reserve & bone-mineral support',
  },
  {
    id: 'cancer-detection',
    name: 'Cancer Detection',
    tagline: 'Preventive early-signal screening & physician-guided panels',
  },
  {
    id: 'stress-aging',
    name: 'Stress & Aging',
    tagline: 'Cortisol rhythm, biological resilience & longevity pace',
  },
];

export const HEALTH_TESTS = [
  // 1. Heart Health
  {
    id: 'heart-advanced-lipid',
    categoryId: 'heart-health',
    group: 'Foundational Panels',
    name: 'Advanced Lipid & ApoB Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 95,
    shortDescription:
      'Goes beyond standard cholesterol to examine atherogenic particle burden and lipid transport balance.',
    biomarkers: [
      { name: 'Apolipoprotein B (ApoB)', role: 'Illustrative particle count indicator' },
      { name: 'Lipoprotein(a)', role: 'Inherited lipid risk context' },
      { name: 'HDL / LDL / Triglycerides', role: 'Core lipid distribution profile' },
      { name: 'Non-HDL Cholesterol', role: 'Combined atherogenic lipid view' },
    ],
    preparation: '8–10 hours overnight fasting recommended (water permitted); morning draw preferred.',
  },
  {
    id: 'heart-vascular-inflammation',
    categoryId: 'heart-health',
    group: 'Specialized Assessments',
    name: 'Vascular Inflammation & Endothelial Check',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 110,
    shortDescription:
      'Explores low-grade vascular stress and oxidative balance alongside core cardiovascular markers.',
    biomarkers: [
      { name: 'hs-CRP', role: 'Systemic vascular inflammation signal' },
      { name: 'Homocysteine', role: 'Methylation & endothelial context' },
      { name: 'Fibrinogen Activity', role: 'Coagulation & vascular flow balance' },
    ],
    preparation: 'Avoid intense endurance exercise for 24 hours prior to collection.',
  },
  {
    id: 'heart-omega-index',
    categoryId: 'heart-health',
    group: 'Specialized Assessments',
    name: 'Cardio-Lipid Fatty Acid Balance',
    popular: false,
    sampleType: 'Dried Blood Spot / Venous',
    placeholderPrice: 85,
    shortDescription:
      'Evaluates cell-membrane fatty acid ratios tied to dietary intake and cardiovascular recovery.',
    biomarkers: [
      { name: 'Omega-3 Index (EPA + DHA)', role: 'Cell membrane fatty acid ratio' },
      { name: 'AA : EPA Ratio', role: 'Fatty acid inflammatory balance' },
      { name: 'Trans-Fatty Acid Profile', role: 'Dietary lipid quality context' },
    ],
    preparation: 'No fasting required; maintain normal daily hydration.',
  },

  // 2. Brain Health
  {
    id: 'brain-neuro-metabolic',
    categoryId: 'brain-health',
    group: 'Foundational Panels',
    name: 'Neuro-Metabolic & Focus Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 115,
    shortDescription:
      'Assesses key metabolic, methylation, and cofactor markers associated with daily mental clarity and energy.',
    biomarkers: [
      { name: 'Vitamin B12 & Active Folate', role: 'Myelin & neurotransmitter cofactor support' },
      { name: 'Homocysteine', role: 'Neurovascular methylation indicator' },
      { name: 'Fasting Insulin & Glucose', role: 'Brain fuel stability context' },
    ],
    preparation: '8 hours fasting recommended; avoid high-dose B-complex supplements 24 hours prior.',
  },
  {
    id: 'brain-neuroprotective-fatty',
    categoryId: 'brain-health',
    group: 'Specialized Assessments',
    name: 'Cognitive Lipid & Antioxidant Screen',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 120,
    shortDescription:
      'Reviews essential membrane lipids and oxidative defense reserves supporting long-term brain resilience.',
    biomarkers: [
      { name: 'DHA Percentage', role: 'Structural neuronal membrane lipid' },
      { name: 'Vitamin E (Alpha-Tocopherol)', role: 'Lipid-soluble antioxidant status' },
      { name: 'CoQ10 Level', role: 'Cellular mitochondrial energy cofactor' },
    ],
    preparation: 'Fasting for 8 hours before morning appointment.',
  },
  {
    id: 'brain-sleep-circadian',
    categoryId: 'brain-health',
    group: 'Specialized Assessments',
    name: 'Circadian & Cognitive Recovery Profile',
    popular: false,
    sampleType: 'At-Home Saliva / Blood',
    placeholderPrice: 105,
    shortDescription:
      'Maps daily stress-recovery signaling and mineral cofactors tied to restorative sleep architecture.',
    biomarkers: [
      { name: 'Morning Cortisol Awakening', role: 'Circadian alertness curve' },
      { name: 'RBC Magnesium', role: 'Neuromuscular relaxation mineral' },
      { name: 'Ferritin', role: 'Oxygen transport & cognitive fatigue context' },
    ],
    preparation: 'Collect morning sample within 30 minutes of waking before caffeine.',
  },

  // 3. Metabolic Health
  {
    id: 'metabolic-glycemic-core',
    categoryId: 'metabolic-health',
    group: 'Foundational Panels',
    name: 'Glycemic & Insulin Sensitivity Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 80,
    shortDescription:
      'Pairs average blood sugar trends with fasting insulin to reveal early metabolic shifts before glucose rises.',
    biomarkers: [
      { name: 'Fasting Glucose', role: 'Baseline circulating blood sugar' },
      { name: 'Fasting Insulin', role: 'Early insulin resistance indicator' },
      { name: 'HbA1c', role: '90-day glycemic average context' },
      { name: 'HOMA-IR Estimate', role: 'Calculated insulin sensitivity index' },
    ],
    preparation: 'Strict 8–12 hours fasting overnight; plain water is encouraged.',
  },
  {
    id: 'metabolic-uric-adipokine',
    categoryId: 'metabolic-health',
    group: 'Specialized Assessments',
    name: 'Cellular Energy & Uric Acid Screen',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 75,
    shortDescription:
      'Evaluates purine metabolism, lactate clearance, and cardiometabolic strain markers.',
    biomarkers: [
      { name: 'Serum Uric Acid', role: 'Purine & metabolic strain context' },
      { name: 'Triglyceride / HDL Ratio', role: 'Metabolic lipid efficiency' },
      { name: 'GGT', role: 'Oxidative & hepatic metabolic marker' },
    ],
    preparation: '8 hours fasting; avoid alcohol for 24 hours prior to testing.',
  },
  {
    id: 'metabolic-comprehensive-longevity',
    categoryId: 'metabolic-health',
    group: 'Specialized Assessments',
    name: 'Metabolic Flexibility Deep Dive',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 135,
    shortDescription:
      'Broad assessment of glucose regulation, lipid partitioning, and metabolic hormone balance.',
    biomarkers: [
      { name: 'Glycated Albumin', role: 'Short-term 2–3 week glycemic shift' },
      { name: 'C-Peptide', role: 'Endogenous insulin output indicator' },
      { name: 'ApoB & Fasting Triglycerides', role: 'Fuel transport & hepatic lipid load' },
    ],
    preparation: '10 hours overnight fasting; morning collection recommended.',
  },

  // 4. Hormonal Health
  {
    id: 'hormonal-core-endocrine',
    categoryId: 'hormonal-health',
    group: 'Foundational Panels',
    name: 'Foundational Endocrine & Vitality Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 125,
    shortDescription:
      'Measures primary pituitary, gonadal, and carrier proteins for a balanced overview of hormonal signaling.',
    biomarkers: [
      { name: 'LH & FSH', role: 'Pituitary reproductive signaling' },
      { name: 'SHBG', role: 'Sex hormone transport & bioavailability' },
      { name: 'DHEA-S', role: 'Adrenal androgen reserve' },
      { name: 'Estradiol (Sensitive)', role: 'Estrogenic tissue signaling' },
    ],
    preparation: 'Best drawn between 7:30 AM and 10:00 AM for diurnal consistency.',
  },
  {
    id: 'hormonal-adrenal-balance',
    categoryId: 'hormonal-health',
    group: 'Specialized Assessments',
    name: 'Adrenal Rhythm & Stress Axis Panel',
    popular: false,
    sampleType: 'Saliva + Venous Draw',
    placeholderPrice: 115,
    shortDescription:
      'Examines how stress-response hormones fluctuate across your day relative to energy and recovery.',
    biomarkers: [
      { name: 'AM / PM Cortisol', role: 'Diurnal HPA-axis output' },
      { name: 'DHEA-S / Cortisol Ratio', role: 'Anabolic vs. stress balance' },
      { name: 'Prolactin', role: 'Neuroendocrine stress sensitivity' },
    ],
    preparation: 'Avoid intense exercise and caffeine prior to morning sample collection.',
  },
  {
    id: 'hormonal-growth-recovery',
    categoryId: 'hormonal-health',
    group: 'Specialized Assessments',
    name: 'Anabolic & Recovery Signaling Screen',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 110,
    shortDescription:
      'Focuses on tissue repair and protein-synthesis signaling pathways important for healthy aging.',
    biomarkers: [
      { name: 'IGF-1', role: 'Growth-factor repair signaling' },
      { name: 'Free & Total Testosterone', role: 'Musculoskeletal & vitality support' },
      { name: 'Albumin', role: 'Protein carrier & nutritional reserve' },
    ],
    preparation: 'Fasting morning draw between 8:00 AM and 10:00 AM recommended.',
  },

  // 5. Thyroid Health
  {
    id: 'thyroid-complete-cascade',
    categoryId: 'thyroid-health',
    group: 'Foundational Panels',
    name: 'Complete Thyroid Function Cascade',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 90,
    shortDescription:
      'Looks beyond TSH alone to inspect active free hormone levels and peripheral conversion.',
    biomarkers: [
      { name: 'TSH', role: 'Pituitary thyroid drive signal' },
      { name: 'Free T4', role: 'Primary circulating prohormone' },
      { name: 'Free T3', role: 'Active cellular thyroid hormone' },
      { name: 'Reverse T3', role: 'Inactive conversion balance' },
    ],
    preparation: 'Pause biotin supplements 48 hours before draw; morning draw preferred.',
  },
  {
    id: 'thyroid-antibody-screen',
    categoryId: 'thyroid-health',
    group: 'Specialized Assessments',
    name: 'Thyroid Autoimmune & Nutrient Screen',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 105,
    shortDescription:
      'Screens thyroid-directed antibodies alongside key mineral cofactors needed for hormone synthesis.',
    biomarkers: [
      { name: 'TPO Antibodies', role: 'Thyroid peroxidase immune activity' },
      { name: 'Thyroglobulin Antibodies', role: 'Thyroid protein antibody screen' },
      { name: 'Selenium & Zinc', role: 'T4-to-T3 enzymatic cofactors' },
    ],
    preparation: 'Pause biotin-containing multivitamins 48 hours prior to test.',
  },

  // 6. Immune Regulation
  {
    id: 'immune-inflammation-core',
    categoryId: 'immune-regulation',
    group: 'Foundational Panels',
    name: 'Immune Balance & Inflammation Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 95,
    shortDescription:
      'Reviews white-blood-cell lineage distribution alongside systemic inflammatory markers.',
    biomarkers: [
      { name: 'CBC with Differential', role: 'Lymphocyte, neutrophil & immune ratios' },
      { name: 'hs-CRP & ESR', role: 'Acute and chronic inflammatory tone' },
      { name: 'Ferritin', role: 'Iron storage & acute-phase response' },
    ],
    preparation: 'Reschedule if experiencing an acute cold or fever for clearer baseline context.',
  },
  {
    id: 'immune-autoimmune-screen',
    categoryId: 'immune-regulation',
    group: 'Specialized Assessments',
    name: 'Cellular Defense & Antibody Screen',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 130,
    shortDescription:
      'Explores immunoglobulin balance and Vitamin D immune-modulating status.',
    biomarkers: [
      { name: '25-OH Vitamin D', role: 'Immune-cell receptor regulation' },
      { name: 'Immunoglobulins (IgA, IgG, IgM)', role: 'Humoral immune capacity' },
      { name: 'ANA Screen (Illustrative)', role: 'Broad self-reactivity screening context' },
    ],
    preparation: 'No special fasting required; stay well hydrated.',
  },

  // 7. Gut Health
  {
    id: 'gut-microbiome-digestive',
    categoryId: 'gut-health',
    group: 'Foundational Panels',
    name: 'Microbiome & Digestive Balance Profile',
    popular: true,
    sampleType: 'At-Home Stool Kit',
    placeholderPrice: 165,
    shortDescription:
      'Evaluates commensal diversity, digestive enzyme output, and gut barrier comfort markers.',
    biomarkers: [
      { name: 'Microbial Diversity Index', role: 'Beneficial flora balance overview' },
      { name: 'Fecal Calprotectin', role: 'Intestinal mucosal calm indicator' },
      { name: 'Pancreatic Elastase', role: 'Digestive enzyme output context' },
      { name: 'Secretory IgA', role: 'Mucosal immune barrier marker' },
    ],
    preparation: 'Collect sample at home following kit timing instructions; avoid antibiotics for 2 weeks if possible.',
  },
  {
    id: 'gut-barrier-sensitivity',
    categoryId: 'gut-health',
    group: 'Specialized Assessments',
    name: 'Gut Barrier & Nutrient Absorption Check',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 100,
    shortDescription:
      'Connects intestinal comfort with downstream nutrient absorption and gluten-response screening.',
    biomarkers: [
      { name: 'tTG-IgA & Total IgA', role: 'Celiac sensitivity screening context' },
      { name: 'Vitamin B12 & Iron Studies', role: 'Small-bowel absorption indicators' },
      { name: 'Zonulin Context (Illustrative)', role: 'Tight-junction barrier research marker' },
    ],
    preparation: 'Maintain regular gluten-containing diet prior to celiac antibody screening.',
  },

  // 8. Liver Health
  {
    id: 'liver-hepatic-function',
    categoryId: 'liver-health',
    group: 'Foundational Panels',
    name: 'Hepatic Function & Detoxification Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 70,
    shortDescription:
      'Assesses hepatocellular enzyme integrity, bilirubin processing, and protein synthesis.',
    biomarkers: [
      { name: 'ALT & AST', role: 'Hepatocellular membrane integrity' },
      { name: 'GGT & Alkaline Phosphatase', role: 'Biliary flow & oxidative load' },
      { name: 'Total & Direct Bilirubin', role: 'Bile pigment processing' },
      { name: 'Albumin & Total Protein', role: 'Hepatic synthetic capacity' },
    ],
    preparation: '8 hours fasting; avoid alcohol and strenuous workouts 24–48 hours beforehand.',
  },
  {
    id: 'liver-fibrosis-metabolic',
    categoryId: 'liver-health',
    group: 'Specialized Assessments',
    name: 'Metabolic Liver & Lipid Load Index',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 95,
    shortDescription:
      'Combines hepatic enzymes with metabolic lipid and platelet indices to contextualize liver workload.',
    biomarkers: [
      { name: 'FIB-4 Input Markers', role: 'Age, AST, ALT & platelet composite' },
      { name: 'Fasting Triglycerides', role: 'Hepatic fat transport context' },
      { name: 'Ferritin', role: 'Iron & hepatic inflammation context' },
    ],
    preparation: '10 hours overnight fasting recommended.',
  },

  // 9. Kidney Health
  {
    id: 'kidney-renal-filtration',
    categoryId: 'kidney-health',
    group: 'Foundational Panels',
    name: 'Renal Filtration & Electrolyte Panel',
    popular: true,
    sampleType: 'Venous Blood + Urine',
    placeholderPrice: 75,
    shortDescription:
      'Combines Cystatin C and Creatinine filtration estimates with electrolyte and urine protein context.',
    biomarkers: [
      { name: 'Cystatin C & eGFR', role: 'Muscle-independent filtration view' },
      { name: 'Creatinine & BUN', role: 'Nitrogen waste clearance' },
      { name: 'Urine Albumin-to-Creatinine', role: 'Glomerular barrier check' },
      { name: 'Sodium, Potassium, Chloride', role: 'Fluid & electrolyte equilibrium' },
    ],
    preparation: 'Stay normally hydrated; avoid heavy creatine supplementation 48 hours prior.',
  },
  {
    id: 'kidney-mineral-stone-risk',
    categoryId: 'kidney-health',
    group: 'Specialized Assessments',
    name: 'Renal Mineral & Acid-Base Balance',
    popular: false,
    sampleType: 'Venous Blood + Urine',
    placeholderPrice: 85,
    shortDescription:
      'Checks calcium, phosphorus, and bicarbonate regulation tied to long-term renal comfort.',
    biomarkers: [
      { name: 'Serum Calcium & Phosphorus', role: 'Renal mineral handling' },
      { name: 'CO2 (Bicarbonate)', role: 'Acid-base buffering balance' },
      { name: 'Uric Acid', role: 'Urinary solute load context' },
    ],
    preparation: 'Hydrate evenly the day before and morning of collection.',
  },

  // 10. Nutritional Health
  {
    id: 'nutritional-micronutrient-core',
    categoryId: 'nutritional-health',
    group: 'Foundational Panels',
    name: 'Essential Micronutrient & Reserve Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 115,
    shortDescription:
      'Identifies common sub-optimal vitamin and mineral reserves affecting energy, immunity, and recovery.',
    biomarkers: [
      { name: '25-OH Vitamin D', role: 'Bone, mood & immune hormone precursor' },
      { name: 'Vitamin B12 & Folate', role: 'Red blood cell & DNA synthesis' },
      { name: 'Ferritin, Iron & TIBC', role: 'Oxygen transport & iron reserves' },
      { name: 'RBC Magnesium & Zinc', role: 'Intracellular enzymatic minerals' },
    ],
    preparation: '8 hours fasting; pause multivitamins for 24 hours before testing.',
  },
  {
    id: 'nutritional-electrolyte-trace',
    categoryId: 'nutritional-health',
    group: 'Specialized Assessments',
    name: 'Trace Element & Antioxidant Status',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 110,
    shortDescription:
      'Evaluates key trace minerals and fat-soluble nutrients supporting cellular defense.',
    biomarkers: [
      { name: 'Copper & Zinc Ratio', role: 'Antioxidant enzyme balance' },
      { name: 'Selenium', role: 'Glutathione & thyroid cofactor' },
      { name: 'Vitamin A & E', role: 'Fat-soluble cellular protection' },
    ],
    preparation: 'Fasting morning draw recommended.',
  },

  // 11. Male Health
  {
    id: 'male-vitality-hormone',
    categoryId: 'male-health',
    group: 'Foundational Panels',
    name: 'Male Vitality & Androgen Balance Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 120,
    shortDescription:
      'Evaluates bioavailable testosterone, pituitary signaling, and cardiometabolic recovery context.',
    biomarkers: [
      { name: 'Total & Free Testosterone', role: 'Energy, muscle & mood signaling' },
      { name: 'SHBG & Albumin', role: 'Hormone transport & free fraction' },
      { name: 'LH & Estradiol', role: 'Pituitary drive & aromatization balance' },
      { name: 'PSA (Age-Guided)', role: 'Prostate baseline screening context' },
    ],
    preparation: 'Draw between 7:00 AM and 10:00 AM after an overnight fast.',
  },
  {
    id: 'male-performance-iron',
    categoryId: 'male-health',
    group: 'Specialized Assessments',
    name: 'Male Endurance, Iron & Prostate Check',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 95,
    shortDescription:
      'Reviews red-blood-cell oxygen capacity, iron balance, and prostate wellness indicators.',
    biomarkers: [
      { name: 'Hematocrit & Hemoglobin', role: 'Oxygen-carrying blood viscosity' },
      { name: 'Total & Free PSA Ratio', role: 'Refined prostate screening view' },
      { name: 'Ferritin & DHEA-S', role: 'Endurance & adrenal recovery reserve' },
    ],
    preparation: 'Avoid cycling and ejaculation for 48 hours prior to PSA measurement.',
  },

  // 12. Female Health
  {
    id: 'female-hormone-cycle',
    categoryId: 'female-health',
    group: 'Foundational Panels',
    name: 'Female Hormone, Cycle & Iron Panel',
    popular: true,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 125,
    shortDescription:
      'Maps reproductive hormone balance alongside iron and thyroid context tailored to women’s physiology.',
    biomarkers: [
      { name: 'Estradiol & Progesterone', role: 'Cycle phase & luteal balance' },
      { name: 'LH, FSH & Prolactin', role: 'Ovarian-pituitary communication' },
      { name: 'Total Testosterone & DHEA-S', role: 'Androgen & energy balance' },
      { name: 'Ferritin & Iron Panel', role: 'Menstrual iron reserve check' },
    ],
    preparation: 'Often timed to Cycle Day 3 or Day 21 depending on clinician guidance.',
  },
  {
    id: 'female-bone-perimenopause',
    categoryId: 'female-health',
    group: 'Specialized Assessments',
    name: 'Ovarian Reserve & Bone-Mineral Support',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 135,
    shortDescription:
      'Provides context for family planning, perimenopausal transitions, and skeletal mineral density.',
    biomarkers: [
      { name: 'AMH (Anti-Müllerian Hormone)', role: 'Ovarian reserve context' },
      { name: 'Vitamin D & Calcium', role: 'Bone mineralization support' },
      { name: 'TSH & Free T4', role: 'Thyroid synergy across life stages' },
    ],
    preparation: 'Morning collection recommended; AMH can be drawn on any cycle day.',
  },

  // 13. Cancer Detection
  {
    id: 'cancer-multi-signal-guide',
    categoryId: 'cancer-detection',
    group: 'Foundational Panels',
    name: 'Preventive Screening & Physician Consultation',
    popular: true,
    sampleType: 'Physician Order + Blood',
    placeholderPrice: 195,
    shortDescription:
      'Pairs age- and risk-profile screening markers with clinician review to guide appropriate preventive imaging.',
    biomarkers: [
      { name: 'CBC & Reticulocyte Profile', role: 'Hematologic baseline overview' },
      { name: 'Age-Appropriate Screen Markers', role: 'Clinician-selected preventive panels' },
      { name: 'Genetic Risk Review Intake', role: 'Family history stratification' },
    ],
    preparation: 'Includes brief pre-order clinician intake to confirm suitability.',
  },
  {
    id: 'cancer-gastro-hema',
    categoryId: 'cancer-detection',
    group: 'Specialized Assessments',
    name: 'Digestive & Hematologic Baseline Check',
    popular: false,
    sampleType: 'At-Home Stool + Blood',
    placeholderPrice: 145,
    shortDescription:
      'Supports proactive routine screening alongside standard guideline-recommended checks.',
    biomarkers: [
      { name: 'Fecal Immunochemical Test (FIT)', role: 'Non-invasive lower GI screening' },
      { name: 'LDH & Alkaline Phosphatase', role: 'Cellular turnover baseline' },
      { name: 'Complete Metabolic Panel', role: 'Organ-system baseline screen' },
    ],
    preparation: 'No dietary restriction required for FIT; follow kit collection guide.',
  },

  // 14. Stress & Aging
  {
    id: 'stress-biological-resilience',
    categoryId: 'stress-aging',
    group: 'Foundational Panels',
    name: 'Stress Resilience & Cellular Aging Panel',
    popular: true,
    sampleType: 'Venous Blood + Saliva',
    placeholderPrice: 140,
    shortDescription:
      'Combines inflammation, glycemic wear, and stress-hormone balance to contextualize long-term pace of aging.',
    biomarkers: [
      { name: 'hs-CRP & Albumin', role: 'Inflammaging & resilience ratio' },
      { name: 'Cortisol & DHEA-S', role: 'Chronic stress adaptation balance' },
      { name: 'HbA1c & Fasting Insulin', role: 'Glycation & cellular energy wear' },
      { name: 'RDW & Lymphocyte Count', role: 'Hematologic aging context' },
    ],
    preparation: '8–10 hours fasting; morning draw before 9:30 AM.',
  },
  {
    id: 'stress-oxidative-nad',
    categoryId: 'stress-aging',
    group: 'Specialized Assessments',
    name: 'Oxidative Stress & Recovery Reserve',
    popular: false,
    sampleType: 'Venous Blood Draw',
    placeholderPrice: 150,
    shortDescription:
      'Examines cellular repair cofactors and oxidative load markers shaped by sleep, training, and stress.',
    biomarkers: [
      { name: 'Glutathione / GGT Balance', role: 'Endogenous antioxidant demand' },
      { name: 'CoQ10 & RBC Magnesium', role: 'Mitochondrial ATP cofactors' },
      { name: '25-OH Vitamin D', role: 'Healthy longevity & immune expression' },
    ],
    preparation: 'Avoid intense training 24 hours prior; overnight fast preferred.',
  },
];
