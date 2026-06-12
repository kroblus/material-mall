-- Development-only demo content. Run after reset-schema.sql and one backend
-- startup so Flyway has applied the baseline schema.

SET FOREIGN_KEY_CHECKS = 0;

DELETE FROM `product_reviews`;
DELETE FROM `notifications`;
DELETE FROM `auth_tokens`;
DELETE FROM `inventory_reservations`;
DELETE FROM `merchant_refund_records`;
DELETE FROM `platform_subsidy_records`;
DELETE FROM `profit_sharing_records`;
DELETE FROM `merchant_order_groups`;
DELETE FROM `audit_events`;
DELETE FROM `payment_attempt_coupons`;
DELETE FROM `payment_attempt_items`;
DELETE FROM `wechat_payment_notification_inbox`;
DELETE FROM `payment_attempts`;
DELETE FROM `coupon_redemptions`;
DELETE FROM `coupons`;
DELETE FROM `product_favorites`;
DELETE FROM `product_history`;
DELETE FROM `delivery_location_points`;
DELETE FROM `delivery_events`;
DELETE FROM `order_items`;
DELETE FROM `delivery_packages`;
DELETE FROM `cart_items`;
DELETE FROM `orders`;
DELETE FROM `carts`;
DELETE FROM `products`;
DELETE FROM `categories`;
DELETE FROM `delivery_people`;
DELETE FROM `merchants`;
DELETE FROM `admins`;
DELETE FROM `users`;
DELETE FROM `platform_settings`;

ALTER TABLE `users` AUTO_INCREMENT = 1;
ALTER TABLE `admins` AUTO_INCREMENT = 1;
ALTER TABLE `merchants` AUTO_INCREMENT = 1;
ALTER TABLE `categories` AUTO_INCREMENT = 1;
ALTER TABLE `products` AUTO_INCREMENT = 1;
ALTER TABLE `carts` AUTO_INCREMENT = 1;
ALTER TABLE `cart_items` AUTO_INCREMENT = 1;
ALTER TABLE `orders` AUTO_INCREMENT = 1;
ALTER TABLE `order_items` AUTO_INCREMENT = 1;
ALTER TABLE `delivery_people` AUTO_INCREMENT = 1;
ALTER TABLE `delivery_packages` AUTO_INCREMENT = 1;
ALTER TABLE `delivery_events` AUTO_INCREMENT = 1;
ALTER TABLE `product_reviews` AUTO_INCREMENT = 1;
ALTER TABLE `notifications` AUTO_INCREMENT = 1;
ALTER TABLE `auth_tokens` AUTO_INCREMENT = 1;
ALTER TABLE `inventory_reservations` AUTO_INCREMENT = 1;
ALTER TABLE `merchant_refund_records` AUTO_INCREMENT = 1;
ALTER TABLE `platform_subsidy_records` AUTO_INCREMENT = 1;
ALTER TABLE `profit_sharing_records` AUTO_INCREMENT = 1;
ALTER TABLE `merchant_order_groups` AUTO_INCREMENT = 1;
ALTER TABLE `audit_events` AUTO_INCREMENT = 1;
ALTER TABLE `payment_attempt_coupons` AUTO_INCREMENT = 1;
ALTER TABLE `payment_attempt_items` AUTO_INCREMENT = 1;
ALTER TABLE `wechat_payment_notification_inbox` AUTO_INCREMENT = 1;
ALTER TABLE `payment_attempts` AUTO_INCREMENT = 1;
ALTER TABLE `coupon_redemptions` AUTO_INCREMENT = 1;
ALTER TABLE `coupons` AUTO_INCREMENT = 1;
ALTER TABLE `product_favorites` AUTO_INCREMENT = 1;
ALTER TABLE `product_history` AUTO_INCREMENT = 1;
ALTER TABLE `delivery_location_points` AUTO_INCREMENT = 1;
ALTER TABLE `platform_settings` AUTO_INCREMENT = 1;

SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO `users`
    (`user_id`, `first_name`, `last_name`, `email`, `password`, `address`, `phone_number`, `created_at`, `email_verified`, `email_verified_at`)
VALUES
    (1, 'Ada', 'Admin', 'admin@example.com', '$2a$10$CWHUKZWHk2alub539EnbvOeJ/hgu0FFxzIRHDot19eCmo33C7p5EC', '88 Harbor Road, Shanghai', '13800000001', NOW(), TRUE, NOW()),
    (2, 'Mina', 'Stone', 'merchant@example.com', '$2a$10$CWHUKZWHk2alub539EnbvOeJ/hgu0FFxzIRHDot19eCmo33C7p5EC', '22 Market Lane, Shanghai', '13800000002', NOW(), TRUE, NOW()),
    (3, 'Leo', 'Buyer', 'buyer@example.com', '$2a$10$CWHUKZWHk2alub539EnbvOeJ/hgu0FFxzIRHDot19eCmo33C7p5EC', '19 Garden Street, Shanghai', '13800000003', NOW(), TRUE, NOW()),
    (4, 'Noah', 'Craft', 'merchant2@example.com', '$2a$10$CWHUKZWHk2alub539EnbvOeJ/hgu0FFxzIRHDot19eCmo33C7p5EC', '51 Studio Avenue, Shanghai', '13800000004', NOW(), TRUE, NOW()),
    (5, 'Drew', 'Driver', 'driver@example.com', '$2a$10$CWHUKZWHk2alub539EnbvOeJ/hgu0FFxzIRHDot19eCmo33C7p5EC', '8 Dispatch Road, Shanghai', '13800000005', NOW(), TRUE, NOW());

INSERT INTO `admins` (`admin_id`, `user_id`) VALUES (1, 1);

INSERT INTO `platform_settings` (`platform_setting_id`, `setting_key`, `setting_value`, `updated_at`)
VALUES (1, 'commission-rate', '0.10', NOW());

INSERT INTO `delivery_people`
    (`delivery_person_id`, `active`, `tracking_enabled`, `tracking_mode`, `created_at`, `user_id`)
VALUES
    (1, TRUE, FALSE, 'Gps', NOW(), 5);

INSERT INTO `merchants`
    (`merchant_id`, `shop_name`, `shop_phone`, `shop_description`, `shop_status`, `submitted_at`, `reviewed_at`, `review_note`, `payment_onboarding_status`, `wechat_sub_merchant_id`, `user_id`)
VALUES
    (1, 'Northline Goods', '021-6600-1001', 'Approved storefront for curated everyday goods.', 'Approved', NOW(), NOW(), NULL, 'COMPLETED', 'DEMO_SUB_MCHID_0001', 2),
    (2, 'Quiet Craft Supply', '021-6600-1002', 'Approved storefront for tools, desk pieces, and compact home essentials.', 'Approved', NOW(), NOW(), NULL, 'COMPLETED', 'DEMO_SUB_MCHID_0002', 4);

INSERT INTO `categories` (`category_id`, `category_name`) VALUES
    (1, 'Home'),
    (2, 'Wellness'),
    (3, 'Kitchen'),
    (4, 'Outdoor'),
    (5, 'Pet'),
    (6, 'Office'),
    (7, 'Travel'),
    (8, 'General');

INSERT INTO `products`
    (`product_id`, `product_image_url`, `product_name`, `description`, `price`, `stock_quantity`, `sales`, `product_status`, `submitted_at`, `reviewed_at`, `review_note`, `category_id`, `merchant_id`)
VALUES
    (1, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80', 'Linen Storage Basket', 'Soft woven storage for blankets, towels, and shelf organization.', 29.90, 42, 134, 'Approved', NOW(), NOW(), NULL, 1, 1),
    (2, 'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=900&q=80', 'Oak Side Table', 'Compact side table with a warm wood finish for living rooms and bedrooms.', 68.00, 18, 73, 'Approved', NOW(), NOW(), NULL, 1, 1),
    (3, 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80', 'Cotton Throw Blanket', 'A breathable throw blanket for quiet evenings and layered seating.', 36.50, 27, 96, 'Approved', NOW(), NOW(), NULL, 1, 2),
    (4, 'https://images.unsplash.com/photo-1616627561950-9f746e330187?auto=format&fit=crop&w=900&q=80', 'Ceramic Candle Set', 'Three unscented ceramic candles for relaxed table and shelf styling.', 24.00, 50, 121, 'Approved', NOW(), NOW(), NULL, 1, 2),
    (5, 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=900&q=80', 'Botanical Hand Wash', 'Gentle everyday hand wash with a clean botanical profile.', 12.80, 88, 205, 'Approved', NOW(), NOW(), NULL, 2, 1),
    (6, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80', 'Daily Wellness Drops', 'Compact wellness drops for simple morning and evening routines.', 22.40, 64, 147, 'Approved', NOW(), NOW(), NULL, 2, 1),
    (7, 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=80', 'Aroma Bath Salt', 'Mineral bath salt with a calm aroma for end-of-day recovery.', 18.60, 39, 83, 'Approved', NOW(), NOW(), NULL, 2, 2),
    (8, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80', 'Travel Skin Balm', 'Pocket skin balm for dry hands, elbows, and travel days.', 15.20, 71, 116, 'Approved', NOW(), NOW(), NULL, 2, 2),
    (9, 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80', 'Stoneware Dinner Bowl', 'Deep stoneware bowl sized for grain bowls, salads, and pasta.', 19.50, 45, 91, 'Approved', NOW(), NOW(), NULL, 3, 1),
    (10, 'https://images.unsplash.com/photo-1514986888952-8cd320577b68?auto=format&fit=crop&w=900&q=80', 'Bamboo Cutting Board', 'Durable bamboo board with a tidy juice groove and smooth edge.', 27.00, 33, 67, 'Approved', NOW(), NOW(), NULL, 3, 1),
    (11, 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=900&q=80', 'Glass Pantry Jars', 'A set of four clear jars for dry goods and counter storage.', 31.75, 26, 58, 'Approved', NOW(), NOW(), NULL, 3, 2),
    (12, 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80', 'Pour Over Coffee Kit', 'Manual coffee kit with a balanced carafe, dripper, and filters.', 44.90, 22, 88, 'Approved', NOW(), NOW(), NULL, 3, 2),
    (13, 'https://images.unsplash.com/photo-1526401485004-2fda9f4d61f9?auto=format&fit=crop&w=900&q=80', 'Canvas Picnic Mat', 'Foldable picnic mat with a water-resistant base for park days.', 34.00, 30, 72, 'Approved', NOW(), NOW(), NULL, 4, 1),
    (14, 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80', 'Trail Lantern', 'Rechargeable lantern for camping tables, balconies, and outages.', 39.80, 29, 104, 'Approved', NOW(), NOW(), NULL, 4, 1),
    (15, 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=900&q=80', 'Insulated Camp Mug', 'Double-wall mug that keeps trail coffee warm without bulky gear.', 16.90, 76, 156, 'Approved', NOW(), NOW(), NULL, 4, 2),
    (16, 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80', 'Garden Tool Roll', 'Canvas roll for compact shears, gloves, markers, and small tools.', 28.40, 24, 61, 'Approved', NOW(), NOW(), NULL, 4, 2),
    (17, 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80', 'Pet Comfort Blanket', 'Washable fleece blanket for beds, sofas, and travel crates.', 21.00, 57, 140, 'Approved', NOW(), NOW(), NULL, 5, 1),
    (18, 'https://images.unsplash.com/photo-1601758125946-6ec2ef64daf8?auto=format&fit=crop&w=900&q=80', 'Slow Feeder Bowl', 'Stable feeder bowl that helps pets eat at a calmer pace.', 17.30, 46, 79, 'Approved', NOW(), NOW(), NULL, 5, 1),
    (19, 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=900&q=80', 'Compact Pet Carrier', 'Structured carrier with breathable mesh and soft interior panels.', 54.00, 15, 39, 'Approved', NOW(), NOW(), NULL, 5, 2),
    (20, 'https://images.unsplash.com/photo-1591946614720-90a587da4a36?auto=format&fit=crop&w=900&q=80', 'Natural Rope Toy', 'Durable cotton rope toy for fetch, tugging, and daily play.', 9.90, 120, 214, 'Approved', NOW(), NOW(), NULL, 5, 2),
    (21, 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80', 'Desk Cable Dock', 'Weighted cable dock that keeps charging cords reachable.', 13.50, 84, 188, 'Approved', NOW(), NOW(), NULL, 6, 1),
    (22, 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80', 'Aluminum Laptop Stand', 'Foldable laptop stand for better posture and cleaner desks.', 32.00, 41, 102, 'Approved', NOW(), NOW(), NULL, 6, 1),
    (23, 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=900&q=80', 'Minimal Notebook Pack', 'Three lay-flat notebooks with smooth paper and muted covers.', 14.40, 92, 170, 'Approved', NOW(), NOW(), NULL, 6, 2),
    (24, 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80', 'Desk Task Lamp', 'Adjustable task lamp with warm LED settings for evening focus.', 48.80, 19, 51, 'Approved', NOW(), NOW(), NULL, 6, 2),
    (25, 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=900&q=80', 'Packing Cube Set', 'Lightweight packing cubes that separate clothes, tech, and small gear.', 25.00, 63, 132, 'Approved', NOW(), NOW(), NULL, 7, 1),
    (26, 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=900&q=80', 'Weekend Duffle Bag', 'Soft-sided duffle with structured handles and a roomy main pocket.', 64.00, 17, 45, 'Approved', NOW(), NOW(), NULL, 7, 1),
    (27, 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80', 'Travel Document Pouch', 'Slim pouch for passports, cards, cables, and receipts.', 18.20, 73, 111, 'Approved', NOW(), NOW(), NULL, 7, 2),
    (28, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80', 'Compact Beach Towel', 'Quick-dry beach towel that folds small and dries quickly.', 23.70, 58, 99, 'Approved', NOW(), NOW(), NULL, 7, 2),
    (29, 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=900&q=80', 'Everyday Utility Pouch', 'Zip pouch for keys, tools, cosmetics, or drawer organization.', 11.80, 101, 176, 'Approved', NOW(), NOW(), NULL, 8, 1),
    (30, 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80', 'Reusable Gift Wrap Set', 'Fabric wrap set for gifts, storage, and table presentation.', 20.50, 36, 62, 'Approved', NOW(), NOW(), NULL, 8, 2);

INSERT INTO `product_reviews`
    (`review_id`, `review_text`, `review_date`, `product_id`, `user_id`)
VALUES
    (1, 'The basket feels sturdy and looks great on open shelving.', NOW(), 1, 3),
    (2, 'The packing cubes made a short trip much easier to organize.', NOW(), 25, 3),
    (3, 'Good texture, simple design, and the bowl is easy to clean.', NOW(), 9, 3);
