-- প্রধান ছবির ক্যাপশন সংরক্ষণের জন্য নিরাপদ, idempotent migration.
-- Supabase SQL Editor-এ একবার চালান।
alter table public.articles
  add column if not exists main_image_caption text;

comment on column public.articles.main_image_caption is
  'Optional caption displayed below the main article image; maximum 500 characters enforced by the admin UI.';
