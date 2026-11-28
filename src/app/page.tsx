"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import type {
  CommunityChallenge,
  CommunityReport,
  EnvironmentalDataset,
  FamilyActivity,
  FamilyMember,
  HouseholdProfile,
  NavTabId,
  TwinActionStatus,
} from "@/types/aeris";
import { PRESET_CITIES } from "@/lib/services/environmental";
import {
  COMMUNITY_LEADERBOARD,
  DEFAULT_HOUSEHOLD_PROFILE,
  INITIAL_COMMUNITY_CHALLENGES,
  INITIAL_COMMUNITY_REPORTS,
  INITIAL_FAMILY_ACTIVITIES,
  INITIAL_FAMILY_MEMBERS,
} from "@/lib/store/default-data";
import { AerisShell } from "@/components/layout/AerisShell";
import { OverviewDashboard } from "@/components/dashboard/OverviewDashboard";
import { CleanAirTwin } from "@/components/twin/CleanAirTwin";
import { ExposureMap } from "@/components/map/ExposureMap";
import { IndoorAirDoctor } from "@/components/indoor/IndoorAirDoctor";
import { WhatIfSimulator } from "@/components/simulator/WhatIfSimulator";
import { CommunityNetwork } from "@/components/community/CommunityNetwork";
import { FamilyDashboard } from "@/components/family/FamilyDashboard";
import { InsightsReports } from "@/components/insights/InsightsReports";
import { SettingsView } from "@/components/settings/SettingsView";
import { AerisAssistantDrawer } from "@/components/assistant/AerisAssistantDrawer";

const CACHE_KEY_ENV = "iris_cached_env_v1";
const CACHE_KEY_PROFILE = "iris_profile_v1";
const CACHE_KEY_API = "iris_api_key_v1";
const CACHE_KEY_PROVIDER = "iris_api_provider_v1";

export default function IrisHomePage() {
  const [activeTab, setActiveTab] = useState<NavTabId>("overview");
  const [selectedLocation, setSelectedLocation] = useState<{
    name: string;
    lat: number;
    lng: number;
  }>({
    name: PRESET_CITIES[0].name,
    lat: PRESET_CITIES[0].latitude,
    lng: PRESET_CITIES[0].longitude,
  });

  const [env, setEnv] = useState<EnvironmentalDataset | null>(null);
  const [loadingEnv, setLoadingEnv] = useState<boolean>(true);
  const [locatingGps, setLocatingGps] = useState<boolean>(false);
  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);

  const [apiKey, setApiKey] = useState<string>("");
  const [apiProvider, setApiProvider] = useState<"gemini" | "openai">("gemini");

  const [profile, setProfile] = useState<HouseholdProfile>(
    DEFAULT_HOUSEHOLD_PROFILE
  );
  const [actionStatuses, setActionStatuses] = useState<
    Record<string, TwinActionStatus>
  >({});

  const [reports, setReports] = useState<CommunityReport[]>(
    INITIAL_COMMUNITY_REPORTS
  );
  const [challenges, setChallenges] = useState<CommunityChallenge[]>(
    INITIAL_COMMUNITY_CHALLENGES
  );
  const [members, setMembers] = useState<FamilyMember[]>(INITIAL_FAMILY_MEMBERS);
  const [activities, setActivities] = useState<FamilyActivity[]>(
    INITIAL_FAMILY_ACTIVITIES
  );

  // Hydrate cached profile & API config on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedProfile = localStorage.getItem(CACHE_KEY_PROFILE);
        if (savedProfile) {
          const parsed = JSON.parse(savedProfile) as HouseholdProfile;
          setProfile(parsed);
          setSelectedLocation({
            name: parsed.locationName,
            lat: parsed.latitude,
            lng: parsed.longitude,
          });
        }
        const savedKey = localStorage.getItem(CACHE_KEY_API);
        if (savedKey) setApiKey(savedKey);
        const savedProvider = localStorage.getItem(CACHE_KEY_PROVIDER);
        if (savedProvider === "openai" || savedProvider === "gemini") {
          setApiProvider(savedProvider);
        }
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          setOfflineMode(true);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const fetchEnvironment = useCallback(
    async (
      loc: { name: string; lat: number; lng: number },
      isOffline: boolean
    ) => {
      if (isOffline) {
        try {
          const cached = localStorage.getItem(CACHE_KEY_ENV);
          if (cached) {
            const parsed = JSON.parse(cached) as EnvironmentalDataset;
            parsed.current.isCached = true;
            setEnv(parsed);
          }
        } catch {
          // ignore
        }
        setLoadingEnv(false);
        return;
      }

      setLoadingEnv(true);
      try {
        const res = await fetch(
          `/api/environment?location=${encodeURIComponent(loc.name)}&lat=${loc.lat}&lng=${loc.lng}`
        );
        if (!res.ok) throw new Error("Failed to fetch");
        const data = (await res.json()) as EnvironmentalDataset;
        data.current.cachedAt = new Date().toISOString();
        setEnv(data);
        try {
          localStorage.setItem(CACHE_KEY_ENV, JSON.stringify(data));
        } catch {
          // ignore quota
        }
      } catch {
        try {
          const cached = localStorage.getItem(CACHE_KEY_ENV);
          if (cached) {
            const parsed = JSON.parse(cached) as EnvironmentalDataset;
            parsed.current.isCached = true;
            setEnv(parsed);
            setOfflineMode(true);
          }
        } catch {
          // ignore
        }
      } finally {
        setLoadingEnv(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchEnvironment(selectedLocation, offlineMode);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedLocation, offlineMode, fetchEnvironment]);

  useEffect(() => {
    const onOffline = () => setOfflineMode(true);
    const onOnline = () => {
      setOfflineMode(false);
      fetchEnvironment(selectedLocation, false);
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [selectedLocation, fetchEnvironment]);

  const handleUpdateProfile = (next: HouseholdProfile) => {
    setProfile(next);
    try {
      localStorage.setItem(CACHE_KEY_PROFILE, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSelectLocation = (loc: {
    name: string;
    lat: number;
    lng: number;
  }) => {
    setSelectedLocation(loc);
    handleUpdateProfile({
      ...profile,
      locationName: loc.name,
      latitude: loc.lat,
      longitude: loc.lng,
    });
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let resolvedName = `My Location (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
        try {
          const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
          if (res.ok) {
            const data = await res.json();
            if (data.name) resolvedName = data.name;
          }
        } catch {
          // keep coordinate label
        }
        handleSelectLocation({ name: resolvedName, lat, lng });
        setLocatingGps(false);
      },
      () => {
        setLocatingGps(false);
        alert(
          "Could not access your GPS location. Please allow location permission in your browser or search your city."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveApiConfig = (
    key: string,
    provider: "gemini" | "openai"
  ) => {
    setApiKey(key);
    setApiProvider(provider);
    try {
      if (key) {
        localStorage.setItem(CACHE_KEY_API, key);
      } else {
        localStorage.removeItem(CACHE_KEY_API);
      }
      localStorage.setItem(CACHE_KEY_PROVIDER, provider);
    } catch {
      // ignore
    }
  };

  const handleLogFamilyActivity = (
    act: Omit<FamilyActivity, "id" | "loggedAt">
  ) => {
    const newAct: FamilyActivity = {
      ...act,
      id: `fa-${Date.now()}`,
      loggedAt: "Just now",
    };
    setActivities((prev) => [newAct, ...prev]);
    setMembers((prev) =>
      prev.map((m) =>
        m.id === act.memberId ? { ...m, points: m.points + act.points } : m
      )
    );
  };

  const handleResetDemo = () => {
    localStorage.removeItem(CACHE_KEY_PROFILE);
    setProfile(DEFAULT_HOUSEHOLD_PROFILE);
    setActionStatuses({});
    setReports(INITIAL_COMMUNITY_REPORTS);
    setChallenges(INITIAL_COMMUNITY_CHALLENGES);
    setMembers(INITIAL_FAMILY_MEMBERS);
    setActivities(INITIAL_FAMILY_ACTIVITIES);
    setOfflineMode(false);
    setSelectedLocation({
      name: PRESET_CITIES[0].name,
      lat: PRESET_CITIES[0].latitude,
      lng: PRESET_CITIES[0].longitude,
    });
  };

  return (
    <MotionConfig reducedMotion="user">
    <AerisShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      env={env}
      loadingEnv={loadingEnv}
      offlineMode={offlineMode}
      onToggleOffline={() => setOfflineMode((v) => !v)}
      selectedLocation={selectedLocation}
      onSelectLocation={handleSelectLocation}
      onUseCurrentLocation={handleUseCurrentLocation}
      locatingGps={locatingGps}
      onRefreshEnv={() => fetchEnvironment(selectedLocation, false)}
      onOpenAssistant={() => setAssistantOpen(true)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
        >
          {activeTab === "overview" && (
            <OverviewDashboard
              env={env}
              loading={loadingEnv}
              profile={profile}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === "twin" && (
            <CleanAirTwin
              env={env}
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              actionStatuses={actionStatuses}
              onUpdateStatus={(id, status) =>
                setActionStatuses((prev) => ({ ...prev, [id]: status }))
              }
            />
          )}

          {activeTab === "map" && <ExposureMap env={env} />}

          {activeTab === "indoor" && <IndoorAirDoctor env={env} />}

          {activeTab === "simulator" && <WhatIfSimulator />}

          {activeTab === "community" && (
            <CommunityNetwork
              reports={reports}
              onSubmitReport={(rep) => setReports((prev) => [rep, ...prev])}
              challenges={challenges}
              onToggleChallenge={(id) =>
                setChallenges((prev) =>
                  prev.map((c) =>
                    c.id === id
                      ? {
                          ...c,
                          joined: !c.joined,
                          participants: c.joined
                            ? c.participants - 1
                            : c.participants + 1,
                        }
                      : c
                  )
                )
              }
              leaderboard={COMMUNITY_LEADERBOARD}
            />
          )}

          {activeTab === "family" && (
            <FamilyDashboard
              members={members}
              activities={activities}
              onLogActivity={handleLogFamilyActivity}
              aqi={env?.current.aqi ?? null}
            />
          )}

          {activeTab === "insights" && (
            <InsightsReports
              env={env}
              profile={profile}
              activities={activities}
            />
          )}

          {activeTab === "settings" && (
            <SettingsView
              offlineMode={offlineMode}
              onToggleOffline={() => setOfflineMode((v) => !v)}
              onResetDemo={handleResetDemo}
              apiKey={apiKey}
              apiProvider={apiProvider}
              onSaveApiConfig={handleSaveApiConfig}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <AerisAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        env={env}
        profile={profile}
        apiKey={apiKey}
        apiProvider={apiProvider}
        onSaveApiConfig={handleSaveApiConfig}
      />
    </AerisShell>
    </MotionConfig>
  );
}
