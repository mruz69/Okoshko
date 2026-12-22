-- Private storage for owner-generated QR PNGs. Each business keeps one replaceable file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('slotly-qr-private', 'slotly-qr-private', false, 2097152, array['image/png'])
on conflict (id) do update
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/png'];
