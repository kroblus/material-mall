-- Local browser-test database only. Never point this script at a production server.
DROP DATABASE IF EXISTS `mall_e2e`;
CREATE DATABASE `mall_e2e`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
