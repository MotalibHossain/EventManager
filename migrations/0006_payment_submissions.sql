-- Payment submissions from members via the registration form. Each row links a person to their payment proof.
create table if not exists payment_submissions (
  id text primary key,
  space_id text not null,
  event_id text not null,
  person_id text not null,
  data text not null default '{}',           -- JSON: method, transaction_id, amount, date, note
  proof_file text,                            -- file id of the uploaded receipt
  status text not null default 'pending',     -- pending, verified, rejected
  reject_reason text,
  created_at text not null,
  updated_at text not null,
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
);
