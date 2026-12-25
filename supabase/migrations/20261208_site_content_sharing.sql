-- Migration dated 2026-12-08 (migration site_content_sharing).
-- Allow a "sharing" content key: the default Open Graph image and per-page overrides.
alter table public.site_content drop constraint site_content_key_check;
alter table public.site_content add constraint site_content_key_check
  check (key = any (array['homepage','announcement','banners','seo','sharing']));
