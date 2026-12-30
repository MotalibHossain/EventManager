-- Invitations: when somebody was invited, and what they answered on the page of their own invitation (/i).
alter table people add column invited_at text;
alter table people add column answer text;          -- 'yes', 'no' or empty
alter table people add column answered_at text;
