import type {
  CommunityChallenge,
  CommunityReport,
  FamilyActivity,
  FamilyMember,
  HouseholdProfile,
  LeaderboardEntry,
} from "@/types/aeris";

export const DEFAULT_HOUSEHOLD_PROFILE: HouseholdProfile = {
  id: "hh-default-01",
  name: "Sharma Household",
  locationName: "New Delhi",
  latitude: 28.6139,
  longitude: 77.209,
  familySize: 4,
  hasSensitiveMembers: true,
  homeType: "apartment",
  hasPurifier: true,
  ventilationType: "cross_ventilation",
  transportPreference: "mixed",
  morningRoutineTime: "06:45",
  commuteTime: "08:15",
  returnTime: "18:00",
  lifestyleNotes: "Two school-going children, morning walk preference when AQI allows.",
  onboarded: true,
};

export const INITIAL_COMMUNITY_REPORTS: CommunityReport[] = [
  {
    id: "rep-1",
    category: "waste_burning",
    title: "Dry leaf & waste burning near Sector 14 park",
    description: "Observed smoke plume around 07:30 AM near the eastern boundary wall.",
    locationLabel: "Sector 14 East Gate",
    moderationStatus: "approved",
    createdAt: "2 hours ago",
    hasPhoto: false,
  },
  {
    id: "rep-2",
    category: "vehicle_idling",
    title: "Extended school-bus & van idling queue",
    description: "12+ vehicles idling for 20 minutes during afternoon pickup.",
    locationLabel: "Oakridge School Lane",
    moderationStatus: "approved",
    createdAt: "5 hours ago",
    hasPhoto: true,
  },
  {
    id: "rep-3",
    category: "dust_activity",
    title: "Uncovered construction sand pile",
    description: "Wind kicking up coarse dust along the pedestrian walkway.",
    locationLabel: "Metro Pillar 42",
    moderationStatus: "approved",
    createdAt: "Yesterday",
    hasPhoto: true,
  },
];

export const INITIAL_COMMUNITY_CHALLENGES: CommunityChallenge[] = [
  {
    id: "ch-1",
    title: "7-Day Low-Emission Commute Challenge",
    description: "Log at least 5 transit, carpool, or cycling commutes this week.",
    participants: 148,
    durationDays: 7,
    joined: true,
    verifiedMetric: "Verified transit/carpool check-ins",
  },
  {
    id: "ch-2",
    title: "Zero-Idling School Drop-Off Pledge",
    description: "Turn off engines when waiting > 30 seconds at school gates.",
    participants: 94,
    durationDays: 14,
    joined: false,
    verifiedMetric: "Parent & school coordinator sign-offs",
  },
  {
    id: "ch-3",
    title: "Standby Power Reduction Week",
    description: "Cut evening peak & standby appliance draw by 15%.",
    participants: 212,
    durationDays: 7,
    joined: false,
    verifiedMetric: "Daily household checklist logs",
  },
];

export const COMMUNITY_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, householdName: "Mehta Family", neighbourhood: "Green Park", verifiedActions: 42, points: 940 },
  { rank: 2, householdName: "Sharma Household", neighbourhood: "Sector 14", verifiedActions: 38, points: 865 },
  { rank: 3, householdName: "Rao Residence", neighbourhood: "Vasant Kunj", verifiedActions: 35, points: 810 },
  { rank: 4, householdName: "Kapoor & Kids", neighbourhood: "Model Town", verifiedActions: 29, points: 695 },
];

export const INITIAL_FAMILY_MEMBERS: FamilyMember[] = [
  { id: "fm-1", name: "Aarav", role: "Parent", points: 32 },
  { id: "fm-2", name: "Priya", role: "Parent", points: 28 },
  { id: "fm-3", name: "Riya", role: "Student", points: 18 },
];

export const INITIAL_FAMILY_ACTIVITIES: FamilyActivity[] = [
  {
    id: "fa-1",
    memberId: "fm-1",
    memberName: "Aarav",
    category: "transport",
    title: "Carpooled to office (2 colleagues)",
    points: 15,
    loggedAt: "Today, 08:40",
  },
  {
    id: "fa-2",
    memberId: "fm-2",
    memberName: "Priya",
    category: "indoor",
    title: "Damp-wiped bedroom & checked HEPA filter",
    points: 12,
    loggedAt: "Today, 09:15",
  },
  {
    id: "fa-3",
    memberId: "fm-3",
    memberName: "Riya",
    category: "energy",
    title: "Switched off study room standby strip",
    points: 8,
    loggedAt: "Yesterday",
  },
  {
    id: "fa-4",
    memberId: "fm-1",
    memberName: "Aarav",
    category: "community",
    title: "Submitted verified idling hotspot report",
    points: 10,
    loggedAt: "Yesterday",
  },
];
