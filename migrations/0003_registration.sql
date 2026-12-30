-- The registration form of an event: people put themselves into its list with the link /r/<code>, without an account.
create table forms (
  code text primary key,                       -- stands in the link; made once and never changed
  space_id text not null,
  event_id text not null,
  open integer not null default 0,             -- 1 = the form takes registrations
  ask text not null default '[]',              -- the details it asks for besides name and mobile
  created_at text not null,
  unique (space_id, event_id),
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
) without rowid;
