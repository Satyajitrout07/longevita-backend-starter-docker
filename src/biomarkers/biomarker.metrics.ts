export const BIOMARKER_METRICS = [
  'WEIGHT',
  'HEART_RATE',
  'BLOOD_GLUCOSE',
  'BLOOD_PRESSURE',
  'TEMPERATURE',
  'BMI',
  'CHOLESTEROL',
  'VITAMIN_D',
] as const;

export type BiomarkerMetricName = (typeof BIOMARKER_METRICS)[number];

type MetricRule = {
  unit: string;
  min: number;
  max: number;
};

export const METRIC_RULES: Record<BiomarkerMetricName, MetricRule> = {
  WEIGHT: { unit: 'kg', min: 20, max: 400 },
  HEART_RATE: { unit: 'bpm', min: 30, max: 250 },
  BLOOD_GLUCOSE: { unit: 'mg/dL', min: 20, max: 600 },
  BLOOD_PRESSURE: { unit: 'mmHg', min: 70, max: 250 },
  TEMPERATURE: { unit: 'C', min: 30, max: 45 },
  BMI: { unit: 'kg/m2', min: 10, max: 80 },
  CHOLESTEROL: { unit: 'mg/dL', min: 50, max: 600 },
  VITAMIN_D: { unit: 'ng/mL', min: 1, max: 200 },
};

const DIASTOLIC_MIN = 40;
const DIASTOLIC_MAX = 150;
const RECORDED_AT_SKEW_MS = 60_000;

export type BiomarkerReadingInput = {
  metric?: string;
  value?: number;
  valueSecondary?: number | null;
  unit?: string;
  recordedAt?: string;
};

export function biomarkerReadingError(input: BiomarkerReadingInput): string | null {
  if (!input.metric || !(input.metric in METRIC_RULES)) {
    return null;
  }

  const metric = input.metric as BiomarkerMetricName;
  const rule = METRIC_RULES[metric];

  if (input.unit !== rule.unit) {
    return `${metric} must use unit ${rule.unit}`;
  }

  if (typeof input.value !== 'number' || Number.isNaN(input.value)) {
    return null;
  }

  if (input.value < rule.min || input.value > rule.max) {
    return `${metric} value must be between ${rule.min} and ${rule.max} ${rule.unit}`;
  }

  if (metric === 'BLOOD_PRESSURE') {
    if (input.valueSecondary == null || Number.isNaN(input.valueSecondary)) {
      return 'BLOOD_PRESSURE requires valueSecondary for diastolic pressure';
    }
    if (input.valueSecondary < DIASTOLIC_MIN || input.valueSecondary > DIASTOLIC_MAX) {
      return `BLOOD_PRESSURE valueSecondary must be between ${DIASTOLIC_MIN} and ${DIASTOLIC_MAX} mmHg`;
    }
  } else if (input.valueSecondary != null) {
    return 'valueSecondary is only allowed for BLOOD_PRESSURE';
  }

  if (input.recordedAt) {
    const recorded = new Date(input.recordedAt);
    if (Number.isNaN(recorded.getTime())) {
      return null;
    }
    if (recorded.getTime() > Date.now() + RECORDED_AT_SKEW_MS) {
      return 'recordedAt cannot be in the future';
    }
  }

  return null;
}
