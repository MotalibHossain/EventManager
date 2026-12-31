-- Payment submissions belong to one organisation and event, like every other table. With the id alone as the key, a backup could
-- not be put into a second account. Every row is kept.
create table payment_submissions_new (
  space_id text not null,
  event_id text not null,
  id text not null,
  person_id text not null,
  data text not null default '{}',            -- JSON: method, transaction_id, amount, date, note, persons, fee, pdf
  proof_file text,                            -- file id of the uploaded receipt
  status text not null default 'pending',     -- pending, verified, rejected
  reject_reason text,
  created_at text not null,
  updated_at text not null,
  primary key (space_id, event_id, id),
  foreign key (space_id, event_id) references events (space_id, id) on delete cascade
);
insert into payment_submissions_new (space_id, event_id, id, person_id, data, proof_file, status, reject_reason, created_at, updated_at)
  select space_id, event_id, id, person_id, data, proof_file, status, reject_reason, created_at, updated_at from payment_submissions;
drop table payment_submissions;
alter table payment_submissions_new rename to payment_submissions;
