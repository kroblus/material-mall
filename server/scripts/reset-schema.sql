-- Development-only reset. This intentionally drops old and new mall tables.
-- Run this against the local mall database, then start the Spring Boot app once
-- so Hibernate can recreate the current schema before running seed-demo-data.sql.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `product_reviews`;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `cart_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `carts`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `merchants`;
DROP TABLE IF EXISTS `admins`;
DROP TABLE IF EXISTS `users`;

DROP TABLE IF EXISTS `user_reviews`;
DROP TABLE IF EXISTS `order_detail`;
DROP TABLE IF EXISTS `category`;
DROP TABLE IF EXISTS `merchant`;
DROP TABLE IF EXISTS `admin`;
DROP TABLE IF EXISTS `Admin`;

SET FOREIGN_KEY_CHECKS = 1;
