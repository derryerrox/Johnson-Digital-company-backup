create table public.jd_site_text (
 text_key text primary key check (text_key in ('index-01', 'index-02', 'index-03', 'index-04', 'index-extra', 'about-01', 'about-02', 'about-03', 'about-04', 'about-05', 'about-06', 'about-07', 'about-08', 'about-09', 'about-10', 'about-11', 'about-12', 'about-13', 'about-14', 'about-15', 'about-16', 'about-17', 'about-18', 'about-19', 'about-20', 'about-21', 'about-22', 'about-23', 'about-extra', 'services-01', 'services-02', 'services-03', 'services-04', 'services-05', 'services-06', 'services-07', 'services-08', 'services-09', 'services-10', 'services-11', 'services-12', 'services-13', 'services-14', 'services-15', 'services-16', 'services-17', 'services-18', 'services-19', 'services-20', 'services-21', 'services-22', 'services-23', 'services-24', 'services-25', 'services-26', 'services-27', 'services-28', 'services-29', 'services-30', 'services-31', 'services-32', 'services-33', 'services-34', 'services-35', 'services-36', 'services-37', 'services-38', 'services-39', 'services-40', 'services-41', 'services-42', 'services-43', 'services-44', 'services-45', 'services-46', 'services-47', 'services-48', 'services-49', 'services-50', 'services-51', 'services-52', 'services-53', 'services-54', 'services-55', 'services-56', 'services-57', 'services-extra', 'industries-01', 'industries-02', 'industries-03', 'industries-04', 'industries-05', 'industries-06', 'industries-07', 'industries-08', 'industries-09', 'industries-10', 'industries-11', 'industries-12', 'industries-13', 'industries-14', 'industries-15', 'industries-16', 'industries-17', 'industries-18', 'industries-19', 'industries-20', 'industries-21', 'industries-22', 'industries-extra', 'work-01', 'work-02', 'work-03', 'work-04', 'work-05', 'work-06', 'work-07', 'work-08', 'work-extra', 'insights-01', 'insights-02', 'insights-03', 'insights-04', 'insights-05', 'insights-06', 'insights-07', 'insights-08', 'insights-extra', 'contact-01', 'contact-extra')),
 mode text not null check (mode in ('replace','hide')),
 text_value text not null default '' check (char_length(text_value) <= 700),
 updated_at timestamptz not null default now(),
 check ((mode='hide' and text_value='') or (mode='replace' and length(btrim(text_value))>0))
);
alter table public.jd_site_text enable row level security;
revoke all on public.jd_site_text from public, anon, authenticated;
grant select, insert, update, delete on public.jd_site_text to service_role;
insert into public.jd_site_images (image_key,category,title,alt_text,section_name,fallback_url)
values ('industry-marine','Industries','Marine services','Luxury yacht at sea','Industries - Marine services','/assets/marine-services-yacht.jpg') on conflict(image_key) do nothing;

-- Align untouched catalogue preview records with the site's current actual assets.
-- No uploaded override or existing published content is changed.
update public.jd_site_images set fallback_url='/assets/hero-digital-network-poster.jpg', title='Homepage globe poster', alt_text='Digital network globe' where image_key='homepage-hero' and storage_path is null;
update public.jd_site_images set fallback_url='/assets/4.JPG', title='Maison Edit', alt_text='Maison Edit beauty studio' where image_key='portfolio-fashion' and storage_path is null;
update public.jd_site_images set fallback_url='/assets/revous.png', title='Revous skincare', alt_text='Revous Natural Collagen collection' where image_key='portfolio-beauty' and storage_path is null;
update public.jd_site_images set fallback_url='/assets/revous.png', title='Beauty and wellness', alt_text='Revous Natural Collagen collection' where image_key='industry-beauty' and storage_path is null;
