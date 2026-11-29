export type AQICategory =
  | "Good"
  | "Moderate"
  | "Unhealthy for Sensitive Groups"
  | "Unhealthy"
  | "Very Unhealthy"
  | "Hazardous"
  | "Unavailable";

export interface PollutantReading {
  aqi: number | null;
  category: AQICategory;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  co: number | null;
  temperatureC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
  trend: "rising" | "falling" | "stable";
  recordedAt: string;
  sourceName: string;
  isDemoData: boolean;
  isCached?: boolean;
  cachedAt?: string;
}

export interface HourlyTrendPoint {
  time: string;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  isForecast?: boolean;
}

export interface DailyTrendPoint {
  day: string;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  isForecast?: boolean;
}

export interface EnvironmentalDataset {
  locationName: string;
  latitude: number;
  longitude: number;
  current: PollutantReading;
  hourly24h: HourlyTrendPoint[];
  daily7d: DailyTrendPoint[];
  forecastAvailable: boolean;
  forecastNote: string;
}

export type RecommendationCategory =
  | "health_outdoor"
  | "transportation"
  | "home_environment"
  | "family_safety"
  | "sustainable_lifestyle";

export interface RecommendationItem {
  id: string;
  category: RecommendationCategory;
  title: string;
  action: string;
  reason: string;
  alternative?: string;
  expectedBenefit: string;
  effort: "Low" | "Medium" | "High";
  timeWindow: string;
  dataSourceOrAssumption: string;
}

export interface HouseholdProfile {
  id: string;
  name: string;
  locationName: string;
  latitude: number;
  longitude: number;
  familySize: number;
  hasSensitiveMembers: boolean;
  homeType: "apartment" | "independent_house" | "townhouse" | "studio";
  hasPurifier: boolean;
  ventilationType: "cross_ventilation" | "exhaust_only" | "sealed_ac" | "natural_windows";
  transportPreference: "car" | "public_transit" | "carpool" | "cycling_walk" | "mixed";
  morningRoutineTime: string;
  commuteTime: string;
  returnTime: string;
  lifestyleNotes: string;
  onboarded: boolean;
}

export type TwinActionStatus = "pending" | "completed" | "skipped" | "irrelevant";

export interface TwinScheduleItem {
  id: string;
  timeBlock: "morning" | "afternoon" | "evening" | "night";
  timeRange: string;
  title: string;
  action: string;
  reason: string;
  expectedBenefit: string;
  effort: "Low" | "Medium" | "High";
  dataSourceOrAssumption: string;
  status: TwinActionStatus;
}

export interface MonitoringStation {
  id: string;
  name: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
  aqi: number | null;
  pm25: number | null;
  source: string;
  lastUpdated: string;
  isDemo: boolean;
}

export interface PollutionHotspot {
  id: string;
  label: string;
  type: "traffic_corridor" | "industrial_zone" | "construction_dust";
  x: number;
  y: number;
  severity: "moderate" | "high";
  note: string;
}

export interface GreenSpace {
  id: string;
  name: string;
  x: number;
  y: number;
  areaHectares: number;
}

export interface RouteOption {
  id: "primary" | "alternative";
  name: string;
  summary: string;
  distanceKm: number;
  estimatedMinutes: number;
  nearestStationAqi: number | null;
  relativeExposureIndex: number;
  exposureLabel: "Lower Relative Exposure" | "Moderate Relative Exposure" | "Higher Relative Exposure";
  assumptions: string[];
  waypoints: { x: number; y: number }[];
  coordinates: [number, number][];
}

export interface RouteComparisonResult {
  origin: string;
  destination: string;
  routes: RouteOption[];
  disclaimer: string;
}

export type RoomType = "bedroom" | "living_room" | "kitchen" | "study_room";

export interface RoomInput {
  roomType: RoomType;
  lengthM: number;
  widthM: number;
  heightM: number;
  occupants: number;
  ventilation: "closed_windows" | "single_window" | "cross_ventilation" | "mechanical_exhaust";
  hasPurifier: boolean;
  question?: string;
  photoDataUrl?: string;
}

export interface RoomDiagnosticResult {
  roomVolumeM3: number;
  areaSqFt: number;
  recommendedCadrM3h: number;
  ventilationGuidance: string;
  humidityGuidance: string;
  dustManagement: string[];
  potentialSources: string[];
  checklist: { id: string; task: string; priority: "High" | "Medium" | "Low" }[];
  visualObservations: string[];
  answer?: string;
  disclaimer: string;
}

export interface SimulationParams {
  scenarioId: string;
  householdsCount: number;
  carpoolAdoptionPct: number;
  transitSwitchPct: number;
  idlingReductionMinutesPerDay: number;
  cyclingDaysPerWeek: number;
  electricityReductionPct: number;
}

export interface SimulationResult {
  baselineCo2KgPerWeek: number;
  modifiedCo2KgPerWeek: number;
  co2AvoidedKgPerWeek: number;
  pm25ExhaustAvoidedGramsPerWeek: number;
  noxAvoidedGramsPerWeek: number;
  percentageDifference: number;
  explanation: string;
  assumptions: string[];
  chartData: {
    metric: string;
    baseline: number;
    modified: number;
    unit: string;
  }[];
}

export interface CommunityReport {
  id: string;
  category: "vehicle_idling" | "waste_burning" | "dust_activity" | "pollution_hotspot";
  title: string;
  description: string;
  locationLabel: string;
  moderationStatus: "pending" | "approved";
  createdAt: string;
  hasPhoto: boolean;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  description: string;
  participants: number;
  durationDays: number;
  joined: boolean;
  verifiedMetric: string;
}

export interface LeaderboardEntry {
  rank: number;
  householdName: string;
  neighbourhood: string;
  verifiedActions: number;
  points: number;
}

export interface FamilyMember {
  id: string;
  name: string;
  role: string;
  points: number;
}

export interface FamilyActivity {
  id: string;
  memberId: string;
  memberName: string;
  category: "transport" | "habits" | "energy" | "indoor" | "community";
  title: string;
  points: number;
  loggedAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  sources?: string[];
}

export type NavTabId =
  | "overview"
  | "twin"
  | "map"
  | "indoor"
  | "simulator"
  | "community"
  | "family"
  | "insights"
  | "settings";
