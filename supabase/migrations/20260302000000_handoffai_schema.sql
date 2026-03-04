-- HandoffAI complete schema
-- Nurses (auto-populated from Supabase Auth on first login)
create table public.nurses (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  created_at timestamptz default now()
);

alter table public.nurses enable row level security;

create policy "Nurses can read all nurses"
  on public.nurses for select
  using (true);

create policy "Users can insert their own nurse profile"
  on public.nurses for insert
  with check (auth.uid() = id);

create policy "Users can update their own nurse profile"
  on public.nurses for update
  using (auth.uid() = id);

-- Shifts
create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  nurse_id uuid references public.nurses(id) on delete cascade not null,
  started_at timestamptz default now(),
  ended_at timestamptz,
  unit text,
  created_at timestamptz default now()
);

alter table public.shifts enable row level security;

create policy "Nurses can read their own shifts"
  on public.shifts for select
  using (auth.uid() = nurse_id);

create policy "Nurses can create their own shifts"
  on public.shifts for insert
  with check (auth.uid() = nurse_id);

create policy "Nurses can update their own shifts"
  on public.shifts for update
  using (auth.uid() = nurse_id);

-- Patients
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid references public.shifts(id) on delete cascade not null,
  room text,
  age integer,
  chief_complaint text,
  raw_input text,
  card_data jsonb,
  esi_level integer check (esi_level between 1 and 5),
  escalation_active boolean default false,
  status text default 'active' check (status in ('active', 'discharged', 'transferred')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.patients enable row level security;

create policy "Nurses can read patients from their shifts"
  on public.patients for select
  using (
    exists (
      select 1 from public.shifts
      where shifts.id = patients.shift_id
      and shifts.nurse_id = auth.uid()
    )
  );

create policy "Nurses can create patients in their shifts"
  on public.patients for insert
  with check (
    exists (
      select 1 from public.shifts
      where shifts.id = patients.shift_id
      and shifts.nurse_id = auth.uid()
    )
  );

create policy "Nurses can update patients in their shifts"
  on public.patients for update
  using (
    exists (
      select 1 from public.shifts
      where shifts.id = patients.shift_id
      and shifts.nurse_id = auth.uid()
    )
  );

-- Patient Updates (append-only log)
create table public.patient_updates (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patients(id) on delete cascade not null,
  nurse_id uuid references public.nurses(id) on delete set null,
  raw_input text,
  card_data jsonb,
  created_at timestamptz default now()
);

alter table public.patient_updates enable row level security;

create policy "Nurses can read updates for their patients"
  on public.patient_updates for select
  using (
    exists (
      select 1 from public.patients
      join public.shifts on shifts.id = patients.shift_id
      where patients.id = patient_updates.patient_id
      and shifts.nurse_id = auth.uid()
    )
  );

create policy "Nurses can create updates for their patients"
  on public.patient_updates for insert
  with check (auth.uid() = nurse_id);

-- Handoff Logs (audit trail)
create table public.handoff_logs (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid references public.shifts(id) on delete cascade not null,
  from_nurse_id uuid references public.nurses(id) on delete set null,
  to_nurse_id uuid references public.nurses(id) on delete set null,
  patient_ids uuid[],
  handoff_text text,
  audio_url text,
  synthesis_confirmed boolean default false,
  created_at timestamptz default now()
);

alter table public.handoff_logs enable row level security;

create policy "Nurses can read handoff logs they gave or received"
  on public.handoff_logs for select
  using (
    auth.uid() = from_nurse_id or auth.uid() = to_nurse_id
  );

create policy "Nurses can create handoff logs"
  on public.handoff_logs for insert
  with check (auth.uid() = from_nurse_id);

create policy "Nurses can update handoff logs they received"
  on public.handoff_logs for update
  using (auth.uid() = to_nurse_id);

-- Auto-create nurse profile on first sign-in
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.nurses (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-update updated_at on patients
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger patients_updated_at
  before update on public.patients
  for each row execute function public.update_updated_at();

-- Indexes for performance
create index idx_shifts_nurse_id on public.shifts(nurse_id);
create index idx_patients_shift_id on public.patients(shift_id);
create index idx_patients_status on public.patients(status);
create index idx_patients_esi_level on public.patients(esi_level);
create index idx_patient_updates_patient_id on public.patient_updates(patient_id);
create index idx_handoff_logs_shift_id on public.handoff_logs(shift_id);
create index idx_handoff_logs_from_nurse on public.handoff_logs(from_nurse_id);
create index idx_handoff_logs_to_nurse on public.handoff_logs(to_nurse_id);
