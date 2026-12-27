-- ZappTeam – Ergänzung 2 (nach 02_ergaenzung.sql ausführen)
-- Vereinsfarben fürs Lichtband: [aussen, Mitte] oder [aussen, Mitte, Übergang], z. B. {#0071B9,#FFDD00,#DC002E}
-- Leer = ZappTeam-Farben. Ändern dürfen die Trainer des Teams (Regel «Team ändern» gibt es schon).

alter table public.teams add column if not exists band_colors text[];

alter table public.teams drop constraint if exists teams_band_colors_check;
alter table public.teams add constraint teams_band_colors_check check (
  band_colors is null
  or (cardinality(band_colors) between 2 and 3
      and array_position(band_colors, null) is null
      and array_to_string(band_colors, ',') ~ '^#[0-9A-Fa-f]{6}(,#[0-9A-Fa-f]{6}){1,2}$')
);

-- Eingeladene sehen die Farben schon vor dem Beitreten
drop function if exists public.team_preview(text);
create function public.team_preview(code text)
returns table(team_name text, club text, as_trainer boolean, band_colors text[])
language sql stable security definer set search_path = public as $$
  select name, club, false, band_colors from teams where invite_code = lower(code)
  union all
  select name, club, true, band_colors from teams where trainer_code = lower(code);
$$;
grant execute on function public.team_preview(text) to anon, authenticated;
