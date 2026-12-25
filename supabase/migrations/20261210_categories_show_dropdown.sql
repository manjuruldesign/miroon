-- Per-category switch for the storefront header dropdown (mega menu). Off by default.
alter table public.categories add column if not exists show_dropdown boolean not null default false;
comment on column public.categories.show_dropdown is 'Show the mega-menu dropdown for this category in the storefront header';
