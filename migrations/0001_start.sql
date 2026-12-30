-- EventManager, first version of the database (Cloudflare D1, SQLite).
--
-- A "space" is everything one club or organisation has. Every table with data of a club begins its key with space_id,
-- and every question the API asks names the space of the person who is signed in. So one club can never reach another one's data.
-- Dates are texts such as 2027-01-08T10:30:00.000Z. Details that can be renamed or added to are kept as JSON.

create table spaces (
  id text primary key,
  name text not null,
  settings text not null default '{}',
  mb integer,                                  -- room for pictures in megabytes; empty = the usual one
  used integer not null default 0,             -- letters taken up by pictures
  tidy integer not null default 0,             -- 1 = look tonight for pictures nobody uses any more
  created_at text not null
) without rowid;

create table users (
  id text primary key,
  space_id text not null references spaces (id) on delete cascade,
  name text not null,
  email text not null unique,
  password text not null default '',           -- salted hash, never the password itself; empty for the super admin
  role text not null default 'owner' check (role in ('owner', 'editor')),
  verified_at text,                            -- opened the link that was sent to this email address
  blocked_at text,                             -- paused by the super admin
  asked_at text,                               -- asked for a new password while the website could not send emails
  created_at text not null,
  seen_at text
) without rowid;
create index users_space on users (space_id);

-- Who is signed in. The browser holds the real key, this table only its fingerprint.
create table sessions (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  stamp text not null default '',              -- for the super admin: changes when the password in the settings changes
  created_at text not null,
  seen_at text not null,
  expires_at text not null
) without rowid;
create index sessions_user on sessions (user_id);

-- Links sent by email: a new password, or "this address is mine". Used once, and only as a fingerprint here.
create table links (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  kind text not null check (kind in ('reset', 'verify')),
  mailed integer not null default 0,           -- 1 = sent to the address itself, so using it proves the address
  created_at text not null,
  expires_at text not null
) without rowid;
create index links_user on links (user_id, kind);

-- Wrong passwords and other things that may not happen too often.
create table tries (key text not null, at text not null);
create index tries_key on tries (key, at);

-- Settings of the whole website, kept by the super admin.
create table site (key text primary key, value text not null) without rowid;

create table events (
  space_id text not null references spaces (id) on delete cascade,
  id text not null,
  data text not null,
  design_id text not null,
  rev integer not null default 1,
  created_at text not null,
  updated_at text not null,
  deleted_at text,
  primary key (space_id, id)
);
-- The page for members is opened by its code, without signing in.
create index events_page on events (json_extract(data, '$.page.code')) where json_extract(data, '$.page.on') = 1;

create table people (
  space_id text not null,
  event_id text not null,
  id text not null,
  sl integer not null,
  data text not null default '{}',
  photo text,
  crop text,
  card text,
  code text not null,
  made_at text,
  printed_at text,
  arrived_at text,
  created_at text not null,
  updated_at text not null,
  deleted_at text,
  primary key (space_id, event_id, id),
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
) without rowid;
create index people_code on people (code);

create table payments (
  space_id text not null,
  event_id text not null,
  id text not null,
  data text not null,
  created_at text not null,
  updated_at text not null,
  deleted_at text,
  primary key (space_id, event_id, id),
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
) without rowid;

-- Each event keeps its own copy of every design it has used, so later changes in the library never change old cards.
create table event_designs (
  space_id text not null,
  event_id text not null,
  design_id text not null,
  data text not null,
  updated_at text not null,
  primary key (space_id, event_id, design_id),
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
);

create table designs (
  space_id text not null references spaces (id) on delete cascade,
  id text not null,
  data text not null,
  position integer not null default 0,
  updated_at text not null,
  primary key (space_id, id)
);

-- Pictures, named by their content, so the same photo is stored once however many events use it. The bytes are base64.
create table files (
  space_id text not null references spaces (id) on delete cascade,
  id text not null,
  mime text not null,
  width integer not null,
  height integer not null,
  size integer not null,
  thumb text,
  created_at text not null,
  data text not null,
  primary key (space_id, id)
);
-- For lists of pictures without reading the pictures themselves.
create index files_size on files (space_id, id, size, mime, width, height);
