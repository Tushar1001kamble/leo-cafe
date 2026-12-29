-- Sample menu and starter offers. Safe to run twice. Edit everything from /admin.
insert into public.categories (id, name, sort) values
  (1, 'Coffee', 1), (2, 'Tea', 2), (3, 'Cold Drinks', 3), (4, 'Snacks', 4), (5, 'Desserts', 5) on conflict do nothing;

insert into public.products (category_id, name, description, price, is_veg, best_seller)
select * from (values
  (1, 'Cappuccino', 'Espresso with steamed milk and a deep layer of foam.', 160, true, true),
  (1, 'Cafe Latte', 'A smooth double shot with plenty of silky milk.', 180, true, false),
  (1, 'Filter Coffee', 'South Indian decoction with hot, frothy milk.', 90, true, false),
  (1, 'Espresso', 'Short, strong and full of flavour.', 110, true, false),
  (2, 'Masala Chai', 'Assam tea simmered with ginger and cardamom.', 70, true, true),
  (2, 'Lemon Honey Tea', 'Black tea with fresh lemon and honey.', 90, true, false),
  (3, 'Cold Brew', 'Steeped for 18 hours and served over ice.', 190, true, true),
  (3, 'Mango Cooler', 'Mango, lime and soda over crushed ice.', 170, true, false),
  (4, 'Margherita Pizza', 'Hand-stretched base, tomato, mozzarella and basil.', 290, true, true),
  (4, 'Paneer Tikka Pizza', 'Spiced paneer, onion and capsicum on a crisp base.', 340, true, false),
  (4, 'Paneer Tikka Sandwich', 'Grilled bread, spiced paneer and mint chutney.', 220, true, true),
  (4, 'Chicken Club Sandwich', 'Roast chicken, egg, tomato and lettuce.', 260, false, false),
  (4, 'Masala Fries', 'Crisp fries tossed in house spice mix.', 140, true, false),
  (5, 'Chocolate Cake', 'Dark chocolate sponge with ganache.', 180, true, false),
  (5, 'Butter Croissant', 'Flaky, golden and baked in the morning.', 140, true, false)
) as v(category_id, name, description, price, is_veg, best_seller)
where not exists (select 1 from public.products);

-- Free Pexels photos that ship with the site (see docs/PHOTOS.md). Uploading a photo in Admin replaces one.
update public.products set image_path = '/photos/' || lower(replace(name, ' ', '-')) || '.jpg'
where image_path is null and name in ('Cappuccino', 'Cafe Latte', 'Filter Coffee', 'Espresso', 'Masala Chai', 'Lemon Honey Tea', 'Cold Brew', 'Mango Cooler',
  'Margherita Pizza', 'Paneer Tikka Pizza', 'Paneer Tikka Sandwich', 'Chicken Club Sandwich', 'Masala Fries', 'Chocolate Cake', 'Butter Croissant');
update public.settings set photos = '{"story": "/photos/cafe.jpg", "gallery": ["/photos/cafe.jpg", "/photos/margherita-pizza.jpg", "/photos/cafe-latte.jpg", "/photos/chocolate-cake.jpg", "/photos/masala-chai.jpg", "/photos/mango-cooler.jpg"]}'
where photos = '{}';

-- Everything starts switched off. Festival dates are suggestions until the owner confirms them.
insert into public.campaigns (name, kind, message, discount_percent, start_date, end_date, weekday, month_day, send_time)
select * from (values
  ('Friday offer', 'weekly', 'The weekend is close. Enjoy {{offer}} on your next visit.', 10, current_date, null::date, 5, null::int, '16:00'::time),
  ('Monthly offer', 'monthly', 'A new month and a fresh treat. Enjoy {{offer}} on your bill.', 15, current_date, null, null, 1, '11:00'),
  ('Birthday', 'birthday', 'Happy birthday, {{name}}! Celebrate with {{offer}} on us.', 30, current_date, null, null, null, '10:00'),
  ('Christmas', 'festival', 'Merry Christmas! Enjoy {{offer}} on cakes and hot drinks.', 20, '2026-12-25', '2026-12-26', null, null, '10:30'),
  ('New Year', 'festival', 'Happy New Year! Start it with {{offer}} on us.', 20, '2027-01-01', '2027-01-03', null, null, '11:00'),
  ('Holi', 'festival', 'Happy Holi! Come by for {{offer}} on cold drinks.', 20, '2027-03-22', '2027-03-23', null, null, '11:00'),
  ('Summer', 'season', 'Beat the heat with {{offer}} on cold brew and coolers.', 15, '2027-04-15', '2027-04-30', null, null, '12:00'),
  ('Monsoon', 'season', 'Rain outside, chai inside. Enjoy {{offer}} on tea and snacks.', 15, '2027-07-01', '2027-07-15', null, null, '16:00'),
  ('Raksha Bandhan', 'festival', 'Happy Raksha Bandhan! Bring your sibling and enjoy {{offer}}.', 20, '2027-08-17', '2027-08-18', null, null, '11:00'),
  ('Diwali', 'festival', 'Happy Diwali! Share something sweet with {{offer}} on desserts.', 25, '2027-10-29', '2027-10-31', null, null, '11:00')
) as v(name, kind, message, discount_percent, start_date, end_date, weekday, month_day, send_time)
where not exists (select 1 from public.campaigns);
