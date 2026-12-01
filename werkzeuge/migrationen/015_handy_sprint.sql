-- 015 (0.20.0): Sprint am Handy getrennt vom PC. Mehrfach ausführbar.
-- Handy-Läufe tragen die Kategorie mit der Endung „-h“ (flaggen-h). Sprint-Bestenliste und
-- Saison-Abzeichen laufen dadurch von selbst getrennt. Für Ruhm, Abzeichen und Tagesaufgaben
-- zählt je Kategorie der bessere Rekord von PC und Handy.

-- Sprint eintragen: jede Kategorie auch mit „-h“
create or replace function public.sprint_eintragen(p_wert int, p_kategorie text default 'flaggen') returns int
language plpgsql security definer set search_path = public as $$
declare
  k text := coalesce(p_kategorie, 'flaggen');
  w int := least(greatest(coalesce(p_wert, 0), 0), 300);
  r int;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet'; end if;
  if regexp_replace(k, '-h$', '') not in ('flaggen', 'karte', 'umrisse', 'hauptstaedte', 'stadtland', 'nachbarn', 'buchstaben', 'kennzeichen', 'groesser', 'mehr', 'schaetzen', 'bombe', 'wissen', 'emoji', 'gemischt') then
    raise exception 'Unbekannte Kategorie';
  end if;
  insert into public.sprint_laeufe (von, kategorie, wert) values (auth.uid(), k, w);
  update public.profile set
    sprints = sprints + 1,
    sprint_treffer = sprint_treffer + w,
    sprint_rekord = case when k = 'flaggen' then greatest(sprint_rekord, w) else sprint_rekord end,
    rekorde = jsonb_set(rekorde, array[k], to_jsonb(greatest(coalesce((rekorde->>k)::int, 0), w))),
    zuletzt = now()
  where id = auth.uid()
  returning (rekorde->>k)::int into r;
  return r;
end $$;

-- Ruhm: je Kategorie der bessere Rekord von PC und Handy (ohne Handy-Rekorde genau wie vorher)
create or replace function public.qb_ruhm_aus(p public.profile) returns int
language sql immutable as $$
  select greatest(0, p.spiele * 10 + p.richtig * 3 + p.siege * 20 + p.sprints * 4 + p.sprint_treffer
    + greatest(p.sprint_rekord, coalesce((p.rekorde->>'flaggen')::int, 0), coalesce((p.rekorde->>'flaggen-h')::int, 0))
    + coalesce((select sum(m) from (
        select max(v::int) as m from jsonb_each_text(p.rekorde) as e(k, v)
        where v ~ '^[0-9]+$' and regexp_replace(k, '-h$', '') <> 'flaggen'
        group by regexp_replace(k, '-h$', '')) je), 0)
    + coalesce(p.ruhm_extra, 0))::int;
$$;

-- Abzeichen für Sprint-Rekorde: der bessere von PC und Handy (muss zu ERFOLGE in js/abzeichen.js passen)
create or replace function public.qb_abzeichen_anzahl(p public.profile, p_stufe int) returns int
language sql stable security definer set search_path = public as $$
  with w(wert, grenzen) as (values
    (p.spiele::bigint, array[5, 25, 75, 200, 500]),
    (p.siege::bigint, array[1, 10, 30, 100, 250]),
    (p.richtig::bigint, array[25, 150, 500, 1500, 4000]),
    (p.punkte::bigint, array[2500, 15000, 50000, 150000, 400000]),
    (p.sprints::bigint, array[5, 25, 75, 200, 500]),
    (coalesce(p.sprint_treffer, 0)::bigint, array[50, 300, 1000, 3000, 8000]),
    ((select count(*) from public.abzeichen a where a.user_id = p.id)::bigint, array[1, 3, 6, 12, 24]),
    (greatest(coalesce(p.sprint_rekord, 0), coalesce((p.rekorde->>'flaggen')::int, 0), coalesce((p.rekorde->>'flaggen-h')::int, 0))::bigint, array[8, 14, 20, 26, 32]),
    (greatest(coalesce((p.rekorde->>'karte')::int, 0), coalesce((p.rekorde->>'karte-h')::int, 0))::bigint, array[4, 8, 12, 16, 20]),
    (greatest(coalesce((p.rekorde->>'umrisse')::int, 0), coalesce((p.rekorde->>'umrisse-h')::int, 0))::bigint, array[5, 10, 15, 20, 25]),
    (greatest(coalesce((p.rekorde->>'hauptstaedte')::int, 0), coalesce((p.rekorde->>'hauptstaedte-h')::int, 0))::bigint, array[5, 10, 15, 20, 25]),
    (greatest(coalesce((p.rekorde->>'stadtland')::int, 0), coalesce((p.rekorde->>'stadtland-h')::int, 0))::bigint, array[5, 10, 15, 20, 25]),
    (greatest(coalesce((p.rekorde->>'nachbarn')::int, 0), coalesce((p.rekorde->>'nachbarn-h')::int, 0))::bigint, array[5, 10, 15, 20, 25]),
    (greatest(coalesce((p.rekorde->>'buchstaben')::int, 0), coalesce((p.rekorde->>'buchstaben-h')::int, 0))::bigint, array[4, 8, 12, 16, 20]),
    (greatest(coalesce((p.rekorde->>'groesser')::int, 0), coalesce((p.rekorde->>'groesser-h')::int, 0))::bigint, array[10, 16, 22, 28, 34]),
    (greatest(coalesce((p.rekorde->>'wissen')::int, 0), coalesce((p.rekorde->>'wissen-h')::int, 0))::bigint, array[4, 8, 12, 16, 20]),
    (greatest(coalesce((p.rekorde->>'gemischt')::int, 0), coalesce((p.rekorde->>'gemischt-h')::int, 0))::bigint, array[6, 12, 18, 24, 30])
  )
  select count(*)::int from w where (select count(*) from unnest(grenzen) g where g <= wert) >= p_stufe;
$$;
revoke all on function public.qb_abzeichen_anzahl(public.profile, int) from public, anon, authenticated;

-- Tagesaufgabe „Sprint in einer Kategorie“: Handy-Läufe zählen mit
create or replace function public.qb_aufgabe_wert(p_uid uuid, p_name text, p_typ text, p_kat text, p_tag date) returns int
language sql stable security definer set search_path = public as $$
  with zeit as (select make_timestamptz(extract(year from p_tag)::int, extract(month from p_tag)::int, extract(day from p_tag)::int, 0, 0, 0, 'Europe/Berlin') as v),
  z as (select v, v + interval '1 day' as b from zeit),
  raum as (
    select e.ord, s.spieler, e.val from public.spiele s, z
    cross join lateral jsonb_array_elements(s.spieler) with ordinality as e(val, ord)
    where s.am >= z.v and s.am < z.b and coalesce(s.kategorie, '') <> 'spiele' and jsonb_array_length(s.spieler) >= 2
      and lower(e.val->>'name') = lower(p_name)
  ),
  lauf as (select l.wert, regexp_replace(l.kategorie, '-h$', '') as kategorie from public.sprint_laeufe l, z where l.von = p_uid and l.am >= z.v and l.am < z.b)
  select (case p_typ
    when 'raumspiele' then (select count(*) from raum)
    when 'raumpunkte' then (select coalesce(sum(coalesce((val->>'pkt')::int, 0)), 0) from raum)
    when 'raumsieg' then (select count(*) from raum where ord = 1 and coalesce((val->>'pkt')::int, 0) > 0)
    when 'treffer' then (select coalesce(sum(wert), 0) from lauf)
    when 'sprint_best' then (select coalesce(max(wert), 0) from lauf)
    when 'sprint_kat' then (select coalesce(max(wert), 0) from lauf where kategorie = p_kat)
    else 0 end)::int;
$$;
revoke all on function public.qb_aufgabe_wert(uuid, text, text, text, date) from public, anon, authenticated;

-- Kontrolle: erwartet true, true, true, true
select position('-h$' in pg_get_functiondef('public.sprint_eintragen(int, text)'::regprocedure)) > 0 as eintragen,
       position('-h$' in pg_get_functiondef('public.qb_ruhm_aus(public.profile)'::regprocedure)) > 0 as ruhm,
       position('karte-h' in pg_get_functiondef('public.qb_abzeichen_anzahl(public.profile, int)'::regprocedure)) > 0 as abzeichen,
       position('-h$' in pg_get_functiondef('public.qb_aufgabe_wert(uuid, text, text, text, date)'::regprocedure)) > 0 as aufgaben;
