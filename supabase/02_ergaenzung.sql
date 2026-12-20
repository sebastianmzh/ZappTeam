-- ZappTeam – Ergänzung 1 (nach 01_schema.sql ausführen)
-- Verbindet Teammitglieder mit ihrem Profil, damit die App die Trainer-Namen anzeigen kann.

-- Profile für schon vorhandene Logins nachtragen (falls es welche gibt)
insert into public.profiles(id, phone)
select id, phone from auth.users
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'team_members_profile_fk') then
    alter table public.team_members
      add constraint team_members_profile_fk foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;
end $$;

