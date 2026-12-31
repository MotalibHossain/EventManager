-- An event may have several registration forms, each with a link and settings of its own. Every form and link from before is kept.
create table forms_new (
  code text primary key,                       -- stands in the link; made once and never changed
  space_id text not null,
  event_id text not null,
  open integer not null default 0,             -- 1 = the form takes registrations
  ask text not null default '[]',              -- the details it asks for besides name and mobile
  created_at text not null,
  design text,
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
) without rowid;
insert into forms_new (code, space_id, event_id, open, ask, created_at, design) select code, space_id, event_id, open, ask, created_at, design from forms;
drop table forms;
alter table forms_new rename to forms;
create index forms_event on forms (space_id, event_id);
-- Who came through which form, so that each form counts its own places.
create table form_entries (
  code text not null references forms (code) on delete cascade,
  person_id text not null,
  primary key (code, person_id)
) without rowid;
insert into form_entries (code, person_id) select f.code, p.id from forms f join people p on p.space_id = f.space_id and p.event_id = f.event_id where json_extract(p.data, '$.viaForm') = 'yes';
