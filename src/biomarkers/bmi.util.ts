export type BmiResult = {
  bmi: number | null;
  bmiCategory: string | null;
  bmiCalculated: boolean;
};

const EMPTY_BMI: BmiResult = {
  bmi: null,
  bmiCategory: null,
  bmiCalculated: false,
};

export function calculateBmi(
  weightKg: number,
  heightCm: number | null | undefined,
): number | null {
  if (heightCm == null || heightCm <= 0 || weightKg <= 0) {
    return null;
  }

  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

export function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export function bmiForWeight(
  weightKg: number,
  heightCm: number | null | undefined,
): BmiResult {
  const bmi = calculateBmi(weightKg, heightCm);
  if (bmi == null) {
    return EMPTY_BMI;
  }

  return {
    bmi,
    bmiCategory: bmiCategory(bmi),
    bmiCalculated: true,
  };
}

export function bmiForReading(
  metric: string,
  value: number,
  heightCm: number | null | undefined,
): BmiResult {
  if (metric !== 'WEIGHT') {
    return EMPTY_BMI;
  }

  return bmiForWeight(value, heightCm);
}
