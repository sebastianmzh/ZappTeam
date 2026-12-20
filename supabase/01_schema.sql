-- ZappTeam – Datenbank-Struktur (Version 1, Gratis-Version)
-- Einmal komplett im Supabase SQL-Editor ausführen.
-- Die Datenbank startet leer: Jeder Trainer legt sein Team selbst an.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------

-- Profil pro Login (Trainer, Eltern, Spieler)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  created_at timestamptz not null default now()
);

-- Team (ein Team = ein Gratis-Konto)
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  club text check (club is null or length(club) <= 80),
  sport text not null default 'Fussball',
  plan text not null default 'free' check (plan in ('free','plus','verein')),
  invite_code text not null unique,          -- Link für Eltern/Spieler
  trainer_code text not null unique,         -- Link für weitere Trainer
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

-- Wer gehört zu welchem Team und mit welcher Rolle
create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('haupttrainer','trainer','mitglied')),
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

-- Spieler im Kader (von Hand erfasst oder bei Anmeldung angelegt)
create table public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  added_by_hand boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.players(team_id);

-- Verknüpfung Login <-> Spieler (Eltern mit Kind, oder Spieler selbst)
create table public.player_links (
  player_id uuid not null references public.players(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (player_id, user_id)
);

-- Wiederkehrende Trainings (jede Woche)
create table public.trainings (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),  -- 1 = Montag … 7 = Sonntag
  start_time time not null,
  end_time time not null,
  location text,
  created_at timestamptz not null default now()
);
create index on public.trainings(team_id);

-- Spiele
create table public.games (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  opponent text not null check (length(trim(opponent)) between 1 and 80),
  is_home boolean not null default true,
  game_date date not null,
  meet_time time,            -- Besammlung
  kickoff time not null,     -- Anpfiff
  location text,
  signup_deadline date,      -- Anmelden bis
  created_at timestamptz not null default now()
);
create index on public.games(team_id, game_date);

-- Zu- und Absagen
-- event_key: 'tr:<training-id>:<YYYY-MM-DD>' für ein Training an einem Tag,
--            'g:<game-id>' für ein Spiel
create table public.responses (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  event_key text not null,
  status text not null check (status in ('yes','no')),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  unique (player_id, event_key)
);
create index on public.responses(team_id, event_key);

-- ---------------------------------------------------------------
-- Hilfsfunktionen für die Zugriffsregeln
-- ---------------------------------------------------------------

create or replace function public.is_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from team_members where team_id = t and user_id = auth.uid());
$$;

create or replace function public.is_trainer(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from team_members where team_id = t and user_id = auth.uid()
                and role in ('haupttrainer','trainer'));
$$;

create or replace function public.is_linked(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from player_links where player_id = p and user_id = auth.uid());
$$;

create or replace function public.new_code() returns text
language sql volatile as $$
  select lower(substr(replace(gen_random_uuid()::text,'-',''),1,10));
$$;

-- ---------------------------------------------------------------
-- Automatik
-- ---------------------------------------------------------------

-- Profil anlegen, sobald sich jemand zum ersten Mal anmeldet
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, phone) values (new.id, new.phone) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Neues Team: Codes vergeben und Ersteller als Haupttrainer eintragen
create or replace function public.team_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_by := auth.uid();
  new.invite_code := new_code();
  new.trainer_code := new_code();
  new.plan := 'free';
  return new;
end $$;
create trigger teams_before_insert before insert on public.teams
  for each row execute function public.team_before_insert();

create or replace function public.team_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into team_members(team_id, user_id, role) values (new.id, new.created_by, 'haupttrainer');
  return new;
end $$;
create trigger teams_after_insert after insert on public.teams
  for each row execute function public.team_after_insert();

-- Gratis-Grenze: höchstens 3 Trainings pro Woche
create or replace function public.limit_trainings() returns trigger
language plpgsql as $$
begin
  if (select count(*) from trainings where team_id = new.team_id) >= 3
     and (select plan from teams where id = new.team_id) = 'free' then
    raise exception 'Gratis-Version: höchstens 3 Trainings pro Woche';
  end if;
  return new;
end $$;
create trigger trainings_limit before insert on public.trainings
  for each row execute function public.limit_trainings();

-- ---------------------------------------------------------------
-- Funktionen, die die App aufruft
-- ---------------------------------------------------------------

-- Team anlegen (Ersteller wird automatisch Haupttrainer)
create or replace function public.create_team(team_name text, club_name text default null, sport_name text default 'Fussball')
returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  insert into teams(name, club, sport, invite_code, trainer_code, created_by)
    values (trim(team_name), nullif(trim(coalesce(club_name,'')),''), coalesce(nullif(sport_name,''),'Fussball'), 'x', 'y', auth.uid())
    returning id into t;
  return t;
end $$;

-- Vorschau vor dem Beitreten: Welches Team steckt hinter dem Link?
create or replace function public.team_preview(code text)
returns table(team_name text, club text, as_trainer boolean)
language sql stable security definer set search_path = public as $$
  select name, club, false from teams where invite_code = lower(code)
  union all
  select name, club, true from teams where trainer_code = lower(code);
$$;

-- Beitreten mit Link. Eltern/Spieler geben den Spielernamen ein.
-- Gibt es den Namen schon im Kader (z. B. von Hand erfasst), wird verknüpft,
-- sonst wird der Spieler neu angelegt.
create or replace function public.join_team(code text, player_name text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  t teams%rowtype;
  p uuid;
  is_tr boolean := false;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;

  select * into t from teams where invite_code = lower(code);
  if not found then
    select * into t from teams where trainer_code = lower(code);
    if not found then raise exception 'Einladungslink ungültig'; end if;
    is_tr := true;
  end if;

  if is_tr then
    if (select count(*) from team_members where team_id = t.id and role in ('haupttrainer','trainer')) >= 3
       and t.plan = 'free'
       and not exists(select 1 from team_members where team_id = t.id and user_id = auth.uid()) then
      raise exception 'Gratis-Version: höchstens 3 Trainer';
    end if;
    insert into team_members(team_id, user_id, role) values (t.id, auth.uid(), 'trainer')
      on conflict (team_id, user_id) do update set role =
        case when team_members.role = 'haupttrainer' then 'haupttrainer' else 'trainer' end;
    return t.id;
  end if;

  if player_name is null or length(trim(player_name)) = 0 then
    raise exception 'Bitte Namen des Spielers eingeben';
  end if;

  insert into team_members(team_id, user_id, role) values (t.id, auth.uid(), 'mitglied')
    on conflict do nothing;

  select id into p from players
    where team_id = t.id and lower(trim(name)) = lower(trim(player_name))
    limit 1;
  if p is null then
    insert into players(team_id, name) values (t.id, trim(player_name)) returning id into p;
  end if;

  insert into player_links(player_id, user_id) values (p, auth.uid()) on conflict do nothing;
  return t.id;
end $$;

-- ---------------------------------------------------------------
-- Zugriffsregeln (Row Level Security)
-- ---------------------------------------------------------------

alter table public.profiles     enable row level security;
alter table public.teams        enable row level security;
alter table public.team_members enable row level security;
alter table public.players      enable row level security;
alter table public.player_links enable row level security;
alter table public.trainings    enable row level security;
alter table public.games        enable row level security;
alter table public.responses    enable row level security;

-- Profile: eigenes Profil lesen/ändern, Namen von Teamkollegen lesen
create policy "eigenes Profil" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());
create policy "Profile im Team" on public.profiles for select
  using (exists(select 1 from team_members a join team_members b on a.team_id = b.team_id
                where a.user_id = auth.uid() and b.user_id = profiles.id));

-- Teams
create policy "Team sehen" on public.teams for select using (is_member(id));
create policy "Team ändern" on public.teams for update using (is_trainer(id)) with check (is_trainer(id));
create policy "Team löschen" on public.teams for delete
  using (exists(select 1 from team_members where team_id = id and user_id = auth.uid() and role = 'haupttrainer'));

-- Mitglieder
create policy "Mitglieder sehen" on public.team_members for select using (is_member(team_id));
create policy "Mitglieder entfernen" on public.team_members for delete
  using (is_trainer(team_id) or user_id = auth.uid());

-- Spieler
create policy "Spieler sehen" on public.players for select using (is_member(team_id));
create policy "Spieler erfassen" on public.players for insert with check (is_trainer(team_id));
create policy "Spieler ändern" on public.players for update using (is_trainer(team_id)) with check (is_trainer(team_id));
create policy "Spieler löschen" on public.players for delete using (is_trainer(team_id));

-- Verknüpfungen
create policy "Verknüpfungen sehen" on public.player_links for select
  using (user_id = auth.uid() or exists(select 1 from players where players.id = player_id and is_trainer(players.team_id)));
create policy "Verknüpfung lösen" on public.player_links for delete
  using (user_id = auth.uid() or exists(select 1 from players where players.id = player_id and is_trainer(players.team_id)));

-- Trainings
create policy "Trainings sehen" on public.trainings for select using (is_member(team_id));
create policy "Trainings erfassen" on public.trainings for insert with check (is_trainer(team_id));
create policy "Trainings ändern" on public.trainings for update using (is_trainer(team_id)) with check (is_trainer(team_id));
create policy "Trainings löschen" on public.trainings for delete using (is_trainer(team_id));

-- Spiele
create policy "Spiele sehen" on public.games for select using (is_member(team_id));
create policy "Spiele erfassen" on public.games for insert with check (is_trainer(team_id));
create policy "Spiele ändern" on public.games for update using (is_trainer(team_id)) with check (is_trainer(team_id));
create policy "Spiele löschen" on public.games for delete using (is_trainer(team_id));

-- Zu-/Absagen: alle im Team sehen sie; ändern darf der Trainer oder wer mit dem Spieler verknüpft ist
create policy "Antworten sehen" on public.responses for select using (is_member(team_id));
create policy "Antwort geben" on public.responses for insert
  with check (is_member(team_id)
              and exists(select 1 from players where players.id = player_id and players.team_id = responses.team_id)
              and (is_trainer(team_id) or is_linked(player_id)));
create policy "Antwort ändern" on public.responses for update
  using (is_trainer(team_id) or is_linked(player_id))
  with check (is_trainer(team_id) or is_linked(player_id));
create policy "Antwort zurücknehmen" on public.responses for delete
  using (is_trainer(team_id) or is_linked(player_id));

grant execute on function public.create_team(text,text,text) to authenticated;
grant execute on function public.join_team(text,text) to authenticated;
grant execute on function public.team_preview(text) to anon, authenticated;

-- Fertig.
