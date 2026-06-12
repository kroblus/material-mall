-- Development-only reset. This intentionally drops old and new mall tables.
-- Run this against the local mall database, then start the Spring Boot app once
-- so Flyway can recreate the current schema before running seed-demo-data.sql.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `product_reviews`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `auth_tokens`;
DROP TABLE IF EXISTS `inventory_reservations`;
DROP TABLE IF EXISTS `merchant_refund_records`;
DROP TABLE IF EXISTS `platform_subsidy_records`;
DROP TABLE IF EXISTS `profit_sharing_records`;
DROP TABLE IF EXISTS `merchant_order_groups`;
DROP TABLE IF EXISTS `audit_events`;
DROP TABLE IF EXISTS `payment_attempt_coupons`;
DROP TABLE IF EXISTS `payment_attempt_items`;
DROP TABLE IF EXISTS `wechat_payment_notification_inbox`;
DROP TABLE IF EXISTS `payment_attempts`;
DROP TABLE IF EXISTS `coupon_redemptions`;
DROP TABLE IF EXISTS `coupons`;
DROP TABLE IF EXISTS `product_favorites`;
DROP TABLE IF EXISTS `product_history`;
DROP TABLE IF EXISTS `delivery_location_points`;
DROP TABLE IF EXISTS `delivery_events`;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `delivery_packages`;
DROP TABLE IF EXISTS `cart_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `carts`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `delivery_people`;
DROP TABLE IF EXISTS `merchants`;
DROP TABLE IF EXISTS `admins`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `platform_settings`;
DROP TABLE IF EXISTS `SPRING_SESSION_ATTRIBUTES`;
DROP TABLE IF EXISTS `SPRING_SESSION`;
DROP TABLE IF EXISTS `flyway_schema_history`;

DROP TABLE IF EXISTS `user_reviews`;
DROP TABLE IF EXISTS `order_detail`;
DROP TABLE IF EXISTS `category`;
DROP TABLE IF EXISTS `merchant`;
DROP TABLE IF EXISTS `admin`;
DROP TABLE IF EXISTS `Admin`;
DROP TABLE IF EXISTS `delivery_person`;
DROP TABLE IF EXISTS `delivery_package`;
DROP TABLE IF EXISTS `delivery_event`;
DROP TABLE IF EXISTS `delivery_location_point`;

SET FOREIGN_KEY_CHECKS = 1;
