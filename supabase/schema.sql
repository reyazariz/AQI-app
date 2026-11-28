-- AERIS AI — Supabase PostgreSQL Schema
-- Run this migration in your Supabase SQL Editor to enable persistent cloud storage.

create extension if not exists "uuid-ossp";

-- 1. User & Household Profiles (AI Clean Air Twin)
create table if not exists public.household_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  location_name text not null,
  latitude double precision not null,
  longitude double precision not null,
  family_size integer not null default 3,
  home_type text not null default 'apartment',
  has_purifier boolean not null default false,
  ventilation_type text not null default 'cross_ventilation',
  transport_preference text not null default 'mixed',
  morning_routine_time text not null default '07:00',
  commute_time text not null default '08:30',
  return_time text not null default '17:30',
  lifestyle_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Environmental Readings Cache
create table if not exists public.environmental_readings (
  id uuid primary key default uuid_generate_v4(),
  location_name text not null,
  latitude double precision not null,
  longitude double precision not null,
  aqi integer not null,
  pm25 double precision,
  pm10 double precision,
  no2 double precision,
  o3 double precision,
  co double precision,
  temperature_c double precision,
  humidity_pct double precision,
  wind_speed_kmh double precision,
  source_name text not null,
  is_measured boolean not null default true,
  recorded_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- 3. AI Recommendations & Twin Schedule State
create table if not exists public.twin_schedule_actions (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid references public.household_profiles(id) on delete cascade,
  time_block text not null check (time_block in ('morning', 'afternoon', 'evening', 'night')),
  action_title text not null,
  status text not null check (status in ('pending', 'completed', 'skipped', 'irrelevant')) default 'pending',
  action_date date not null default current_date,
  updated_at timestamptz not null default now()
);

-- 4. Indoor Air Doctor Room Profiles
create table if not exists public.indoor_rooms (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid references public.household_profiles(id) on delete cascade,
  room_type text not null check (room_type in ('bedroom', 'living_room', 'kitchen', 'study_room')),
  length_m double precision not null,
  width_m double precision not null,
  height_m double precision not null default 2.8,
  occupants integer not null default 1,
  ventilation_type text not null,
  has_purifier boolean not null default false,
  notes text,
  updated_at timestamptz not null default now()
);

-- 5. Community Clean Air Reports (Moderation-gated)
create table if not exists public.community_reports (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('vehicle_idling', 'waste_burning', 'dust_activity', 'pollution_hotspot')),
  title text not null,
  description text not null,
  location_label text not null,
  latitude double precision,
  longitude double precision,
  photo_url text,
  moderation_status text not null check (moderation_status in ('pending', 'approved', 'rejected')) default 'pending',
  created_at timestamptz not null default now()
);

-- 6. Family Clean Air Score Activities
create table if not exists public.family_activities (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid references public.household_profiles(id) on delete cascade,
  member_name text not null,
  category text not null check (category in ('transport', 'habits', 'energy', 'indoor', 'community')),
  title text not null,
  points integer not null,
  logged_at timestamptz not null default now()
);

-- 7. Smart School Profiles & Aggregate Logs
create table if not exists public.school_profiles (
  id uuid primary key default uuid_generate_v4(),
  admin_user_id uuid references auth.users(id) on delete set null,
  school_name text not null,
  city text not null,
  student_count integer not null,
  classroom_count integer not null,
  has_filtration boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.household_profiles enable row level security;
alter table public.twin_schedule_actions enable row level security;
alter table public.indoor_rooms enable row level security;
alter table public.community_reports enable row level security;
alter table public.family_activities enable row level security;
alter table public.school_profiles enable row level security;
