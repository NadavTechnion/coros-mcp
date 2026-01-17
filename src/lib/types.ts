import { z } from 'zod';

// ============================================================================
// Activity Types
// ============================================================================

export const Activity = z.object({
    date: z.number(),
    labelId: z.string(),
    name: z.string().nullish(),
    sportType: z.number(),
});

export type Activity = z.infer<typeof Activity>;

// ============================================================================
// Profile Types
// ============================================================================

export const HeartRateZone = z.object({
    name: z.string(),
    min: z.number(),
    max: z.number(),
});

export const PaceZone = z.object({
    name: z.string(),
    pace: z.number(), // seconds per km
});

export const PrivateProfile = z.object({
    birthdate: z.string().optional(),
    sex: z.number().optional(), // 1=male, 2=female
    height: z.number().optional(), // cm
    weight: z.number().optional(), // kg
    heartRateZones: z.array(HeartRateZone).optional(),
    paceZones: z.array(PaceZone).optional(),
    lactateThresholdPace: z.number().optional(),
});

export type HeartRateZone = z.infer<typeof HeartRateZone>;
export type PaceZone = z.infer<typeof PaceZone>;
export type PrivateProfile = z.infer<typeof PrivateProfile>;

// ============================================================================
// EvoLab Types
// ============================================================================

export const RunningFitness = z.object({
    endurance: z.number().optional(),
    threshold: z.number().optional(),
    speed: z.number().optional(),
    sprint: z.number().optional(),
});

export const TrainingStatus = z.object({
    baseFitness: z.number().optional(),
    loadImpact: z.number().optional(),
    intensityTrend: z.string().optional(),
});

export const RecoveryData = z.object({
    recoveryPercentage: z.number().optional(),
    remainingTime: z.number().optional(), // hours
});

export const EfficiencyData = z.object({
    sevenDayScore: z.number().optional(),
    trend: z.string().optional(),
});

export const EvoLabMetrics = z.object({
    runningFitness: RunningFitness.optional(),
    trainingStatus: TrainingStatus.optional(),
    recovery: RecoveryData.optional(),
    efficiency: EfficiencyData.optional(),
});

export type RunningFitness = z.infer<typeof RunningFitness>;
export type TrainingStatus = z.infer<typeof TrainingStatus>;
export type RecoveryData = z.infer<typeof RecoveryData>;
export type EfficiencyData = z.infer<typeof EfficiencyData>;
export type EvoLabMetrics = z.infer<typeof EvoLabMetrics>;

// ============================================================================
// Activity Detail Types
// ============================================================================

export const ActivitySummary = z.object({
    distance: z.number(), // decimeters
    avgHr: z.number().optional(),
    maxHr: z.number().optional(),
    avgPower: z.number().optional(),
    maxPower: z.number().optional(),
    avgCadence: z.number().optional(),
    trainingLoad: z.number().optional(),
    calorie: z.number().optional(), // 1/1000 scale
    aerobicEffect: z.number().optional(),
    anaerobicEffect: z.number().optional(),
    vo2max: z.number().optional(),
    efficiency: z.number().optional(),
});

export const LapData = z.object({
    lapType: z.string().optional(),
    avgPace: z.number().optional(), // seconds per km
    avgHr: z.number().optional(),
    avgPower: z.number().optional(),
    groundTime: z.number().optional(), // milliseconds
    strideHeight: z.number().optional(), // centimeters
    distance: z.number().optional(),
    duration: z.number().optional(),
});

export const FrequencyPoint = z.object({
    gpsLat: z.number().optional(), // scaled by 10,000,000
    gpsLon: z.number().optional(), // scaled by 10,000,000
    timestamp: z.number(), // deciseconds
    heart: z.number().optional(),
    power: z.number().optional(),
    cadence: z.number().optional(),
    speed: z.number().optional(), // mm/s
    altitude: z.number().optional(), // decimeters
    groundTime: z.number().optional(),
    verticalStrideRatio: z.number().optional(),
    verticalVibration: z.number().optional(),
});

export const ZoneData = z.object({
    name: z.string(),
    time: z.number(), // seconds
    percentage: z.number().optional(),
});

export const ZoneList = z.object({
    type: z.string(), // "HR", "Pace", "Power"
    zones: z.array(ZoneData),
});

export const WeatherData = z.object({
    temperature: z.number().optional(), // 10x scale
    humidity: z.number().optional(), // 10x scale
    windSpeed: z.number().optional(),
    windDirection: z.string().optional(),
    weatherType: z.string().optional(),
});

export const ActivityDetail = z.object({
    summary: ActivitySummary,
    lapList: z.array(LapData).optional(),
    frequencyList: z.array(FrequencyPoint).optional(),
    zoneList: z.array(ZoneList).optional(),
    weather: WeatherData.optional(),
});

export type ActivitySummary = z.infer<typeof ActivitySummary>;
export type LapData = z.infer<typeof LapData>;
export type FrequencyPoint = z.infer<typeof FrequencyPoint>;
export type ZoneData = z.infer<typeof ZoneData>;
export type ZoneList = z.infer<typeof ZoneList>;
export type WeatherData = z.infer<typeof WeatherData>;
export type ActivityDetail = z.infer<typeof ActivityDetail>;

// ============================================================================
// Training Calendar Types
// ============================================================================

export const TrainingScheduleItem = z.object({
    date: z.string(),
    type: z.string(), // "workout", "rest", "race"
    name: z.string().optional(),
    description: z.string().optional(),
    completed: z.boolean().optional(),
});

export const TrainingSchedule = z.object({
    items: z.array(TrainingScheduleItem),
    summary: z.object({
        totalPlanned: z.number(),
        totalCompleted: z.number(),
    }).optional(),
});

export type TrainingScheduleItem = z.infer<typeof TrainingScheduleItem>;
export type TrainingSchedule = z.infer<typeof TrainingSchedule>;

// ============================================================================
// Sport Types
// ============================================================================

export type SportTypeMapping = Record<number, string>;
