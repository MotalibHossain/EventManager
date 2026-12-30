-- Short links (is.gd) that were already made, so none is made twice. `long` is the whole address it leads to.
create table shorts (
  space_id text not null,
  event_id text not null,
  long text not null,
  url text not null,
  created_at text not null,
  primary key (space_id, event_id, long),
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
) without rowid;
