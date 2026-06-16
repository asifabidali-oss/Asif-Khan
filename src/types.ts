export type ReadingType = "fasting" | "before_meal" | "after_meal" | "random";

export interface BloodSugarReading {
  id: string;
  value: number; // in mg/dL
  type: ReadingType;
  timestamp: string; // Date string
  notes?: string;
}

export interface SugarLimits {
  fastingMin: number;
  fastingMax: number;
  beforeMealMin: number;
  beforeMealMax: number;
  afterMealMin: number;
  afterMealMax: number;
  randomMin: number;
  randomMax: number;
}

export interface AlarmConfig {
  enabled: boolean;
  highThreshold: number; // custom mg/dL limit that immediately sets off the alarm
  type: "beep" | "pulse" | "vintage" | "synthesizer";
  volume: number; // 0 to 1
}

export interface AdvisorResponse {
  status: "success" | "warning" | "alert";
  summary: string;
  summaryEnglish: string;
  dos: string[];
  donts: string[];
  analysis: string;
  glycemicIndexImpact: "Low" | "Medium" | "High";
  suggestedAlternatives: string[];
}
