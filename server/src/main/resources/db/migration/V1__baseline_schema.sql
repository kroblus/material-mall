CREATE TABLE users (
    user_id INT NOT NULL AUTO_INCREMENT,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    email VARCHAR(100),
    password VARCHAR(255),
    address LONGTEXT,
    phone_number VARCHAR(15),
    created_at DATETIME(6),
    email_verified BIT(1) NOT NULL DEFAULT b'0',
    email_verified_at DATETIME(6),
    PRIMARY KEY (user_id),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE auth_tokens (
    auth_token_id INT NOT NULL AUTO_INCREMENT,
    purpose VARCHAR(40) NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    email VARCHAR(100) NOT NULL,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    created_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    consumed_at DATETIME(6),
    user_id INT,
    PRIMARY KEY (auth_token_id),
    CONSTRAINT uk_auth_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_auth_tokens_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);
CREATE INDEX idx_auth_tokens_email_purpose ON auth_tokens (email, purpose);
CREATE INDEX idx_auth_tokens_expiry ON auth_tokens (expires_at);

CREATE TABLE admins (
    admin_id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    PRIMARY KEY (admin_id),
    CONSTRAINT fk_admins_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE merchants (
    merchant_id INT NOT NULL AUTO_INCREMENT,
    shop_name VARCHAR(100),
    shop_phone VARCHAR(100),
    shop_description LONGTEXT,
    shop_status VARCHAR(255),
    submitted_at DATETIME(6),
    reviewed_at DATETIME(6),
    review_note LONGTEXT,
    payment_onboarding_status VARCHAR(40) NOT NULL DEFAULT 'NOT_STARTED',
    wechat_sub_merchant_id VARCHAR(32),
    user_id INT NOT NULL,
    PRIMARY KEY (merchant_id),
    CONSTRAINT fk_merchants_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE delivery_people (
    delivery_person_id INT NOT NULL AUTO_INCREMENT,
    active BIT NOT NULL,
    created_at DATETIME(6),
    tracking_enabled BIT,
    tracking_mode VARCHAR(20),
    user_id INT NOT NULL,
    PRIMARY KEY (delivery_person_id),
    CONSTRAINT fk_delivery_people_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE categories (
    category_id INT NOT NULL AUTO_INCREMENT,
    category_name VARCHAR(50),
    PRIMARY KEY (category_id),
    CONSTRAINT uk_categories_name UNIQUE (category_name)
);

CREATE TABLE products (
    product_id INT NOT NULL AUTO_INCREMENT,
    product_image_url VARCHAR(255),
    product_name VARCHAR(120),
    description LONGTEXT,
    price DECIMAL(12, 2),
    stock_quantity INT,
    low_stock_threshold INT NOT NULL DEFAULT 10,
    low_stock_alert_active BIT NOT NULL DEFAULT 0,
    sales INT NOT NULL,
    product_status VARCHAR(255) NOT NULL,
    submitted_at DATETIME(6),
    reviewed_at DATETIME(6),
    review_note LONGTEXT,
    category_id INT NOT NULL,
    merchant_id INT,
    PRIMARY KEY (product_id),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (category_id),
    CONSTRAINT fk_products_merchant FOREIGN KEY (merchant_id) REFERENCES merchants (merchant_id)
);

CREATE TABLE carts (
    cart_id INT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6),
    user_id INT NOT NULL,
    PRIMARY KEY (cart_id),
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE cart_items (
    cart_item_id INT NOT NULL AUTO_INCREMENT,
    quantity INT NOT NULL,
    cart_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY (cart_item_id),
    CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts (cart_id),
    CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products (product_id)
);

CREATE TABLE orders (
    order_id INT NOT NULL AUTO_INCREMENT,
    order_date DATETIME(6),
    total_amount DECIMAL(12, 2),
    order_status VARCHAR(255) NOT NULL,
    shipping_address LONGTEXT,
    payment_method VARCHAR(120),
    payment_summary VARCHAR(120),
    user_id INT NOT NULL,
    PRIMARY KEY (order_id),
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE delivery_packages (
    delivery_package_id INT NOT NULL AUTO_INCREMENT,
    status VARCHAR(255) NOT NULL,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    assigned_at DATETIME(6),
    delivered_at DATETIME(6),
    order_id INT NOT NULL,
    merchant_id INT,
    delivery_person_id INT,
    PRIMARY KEY (delivery_package_id),
    CONSTRAINT fk_delivery_packages_order FOREIGN KEY (order_id) REFERENCES orders (order_id),
    CONSTRAINT fk_delivery_packages_merchant FOREIGN KEY (merchant_id) REFERENCES merchants (merchant_id),
    CONSTRAINT fk_delivery_packages_person FOREIGN KEY (delivery_person_id) REFERENCES delivery_people (delivery_person_id)
);

CREATE TABLE order_items (
    order_detail_id INT NOT NULL AUTO_INCREMENT,
    cart_quantity INT NOT NULL,
    price DECIMAL(12, 2) NOT NULL,
    fulfillment_status VARCHAR(255),
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    delivery_package_id INT,
    PRIMARY KEY (order_detail_id),
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (order_id),
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (product_id),
    CONSTRAINT fk_order_items_package FOREIGN KEY (delivery_package_id) REFERENCES delivery_packages (delivery_package_id)
);

CREATE TABLE delivery_events (
    delivery_event_id INT NOT NULL AUTO_INCREMENT,
    status VARCHAR(255) NOT NULL,
    note LONGTEXT,
    created_at DATETIME(6) NOT NULL,
    delivery_package_id INT NOT NULL,
    delivery_person_id INT,
    PRIMARY KEY (delivery_event_id),
    CONSTRAINT fk_delivery_events_package FOREIGN KEY (delivery_package_id) REFERENCES delivery_packages (delivery_package_id),
    CONSTRAINT fk_delivery_events_person FOREIGN KEY (delivery_person_id) REFERENCES delivery_people (delivery_person_id)
);

CREATE TABLE delivery_location_points (
    delivery_location_point_id INT NOT NULL AUTO_INCREMENT,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    accuracy_meters FLOAT(53),
    source VARCHAR(20) NOT NULL,
    recorded_at DATETIME(6) NOT NULL,
    delivery_person_id INT NOT NULL,
    PRIMARY KEY (delivery_location_point_id),
    CONSTRAINT fk_delivery_location_person FOREIGN KEY (delivery_person_id) REFERENCES delivery_people (delivery_person_id)
);
CREATE INDEX idx_delivery_location_person_recorded
    ON delivery_location_points (delivery_person_id, recorded_at);

CREATE TABLE product_reviews (
    review_id INT NOT NULL AUTO_INCREMENT,
    review_text LONGTEXT,
    rating INT,
    review_date DATETIME(6),
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    PRIMARY KEY (review_id),
    CONSTRAINT uk_product_reviews_product_user UNIQUE (product_id, user_id),
    CONSTRAINT fk_product_reviews_product FOREIGN KEY (product_id) REFERENCES products (product_id),
    CONSTRAINT fk_product_reviews_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE product_favorites (
    favorite_id INT NOT NULL AUTO_INCREMENT,
    created_at DATETIME(6),
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY (favorite_id),
    CONSTRAINT uk_product_favorites_user_product UNIQUE (user_id, product_id),
    CONSTRAINT fk_product_favorites_user FOREIGN KEY (user_id) REFERENCES users (user_id),
    CONSTRAINT fk_product_favorites_product FOREIGN KEY (product_id) REFERENCES products (product_id)
);

CREATE TABLE product_history (
    history_id INT NOT NULL AUTO_INCREMENT,
    viewed_at DATETIME(6),
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY (history_id),
    CONSTRAINT uk_product_history_user_product UNIQUE (user_id, product_id),
    CONSTRAINT fk_product_history_user FOREIGN KEY (user_id) REFERENCES users (user_id),
    CONSTRAINT fk_product_history_product FOREIGN KEY (product_id) REFERENCES products (product_id)
);

CREATE TABLE notifications (
    notification_id INT NOT NULL AUTO_INCREMENT,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message LONGTEXT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    read_at DATETIME(6),
    archived_at DATETIME(6),
    user_id INT NOT NULL,
    PRIMARY KEY (notification_id),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (user_id)
);
CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at);

CREATE TABLE platform_settings (
    platform_setting_id INT NOT NULL AUTO_INCREMENT,
    setting_key VARCHAR(80) NOT NULL,
    setting_value VARCHAR(255) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (platform_setting_id),
    CONSTRAINT uk_platform_settings_key UNIQUE (setting_key)
);

CREATE TABLE coupons (
    coupon_id INT NOT NULL AUTO_INCREMENT,
    scope VARCHAR(20) NOT NULL,
    discount_type VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    discount_value DECIMAL(12, 2) NOT NULL,
    minimum_spend DECIMAL(12, 2) NOT NULL DEFAULT 0,
    valid_from DATETIME(6),
    valid_until DATETIME(6),
    total_usage_limit INT,
    used_count INT NOT NULL DEFAULT 0,
    per_user_usage_limit INT,
    enabled BIT(1) NOT NULL DEFAULT b'1',
    created_at DATETIME(6) NOT NULL,
    merchant_id INT,
    PRIMARY KEY (coupon_id),
    CONSTRAINT fk_coupons_merchant FOREIGN KEY (merchant_id) REFERENCES merchants (merchant_id)
);
CREATE INDEX idx_coupons_scope_enabled ON coupons (scope, enabled);
CREATE INDEX idx_coupons_merchant_enabled ON coupons (merchant_id, enabled);

CREATE TABLE coupon_redemptions (
    coupon_redemption_id INT NOT NULL AUTO_INCREMENT,
    discount_amount DECIMAL(12, 2) NOT NULL,
    redeemed_at DATETIME(6) NOT NULL,
    coupon_id INT NOT NULL,
    user_id INT NOT NULL,
    order_id INT NOT NULL,
    PRIMARY KEY (coupon_redemption_id),
    CONSTRAINT fk_coupon_redemptions_coupon FOREIGN KEY (coupon_id) REFERENCES coupons (coupon_id),
    CONSTRAINT fk_coupon_redemptions_user FOREIGN KEY (user_id) REFERENCES users (user_id),
    CONSTRAINT fk_coupon_redemptions_order FOREIGN KEY (order_id) REFERENCES orders (order_id)
);
CREATE INDEX idx_coupon_redemptions_coupon_user ON coupon_redemptions (coupon_id, user_id);

CREATE TABLE payment_attempts (
    payment_attempt_id INT NOT NULL AUTO_INCREMENT,
    payment_reference VARCHAR(64) NOT NULL,
    provider VARCHAR(30) NOT NULL,
    channel VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    provider_transaction_id VARCHAR(100),
    checkout_url LONGTEXT,
    shipping_address LONGTEXT,
    created_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    paid_at DATETIME(6),
    user_id INT NOT NULL,
    order_id INT,
    PRIMARY KEY (payment_attempt_id),
    CONSTRAINT uk_payment_attempts_reference UNIQUE (payment_reference),
    CONSTRAINT uk_payment_attempts_provider_transaction UNIQUE (provider_transaction_id),
    CONSTRAINT uk_payment_attempts_order UNIQUE (order_id),
    CONSTRAINT fk_payment_attempts_user FOREIGN KEY (user_id) REFERENCES users (user_id),
    CONSTRAINT fk_payment_attempts_order FOREIGN KEY (order_id) REFERENCES orders (order_id)
);
CREATE INDEX idx_payment_attempts_user_created ON payment_attempts (user_id, created_at);
CREATE INDEX idx_payment_attempts_status_expiry ON payment_attempts (status, expires_at);

CREATE TABLE wechat_payment_notification_inbox (
    wechat_payment_notification_inbox_id INT NOT NULL AUTO_INCREMENT,
    payment_reference VARCHAR(64) NOT NULL,
    provider_transaction_id VARCHAR(100) NOT NULL,
    sub_order_transactions LONGTEXT NOT NULL,
    status VARCHAR(30) NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    received_at DATETIME(6) NOT NULL,
    processed_at DATETIME(6),
    last_error LONGTEXT,
    PRIMARY KEY (wechat_payment_notification_inbox_id),
    CONSTRAINT uk_wechat_payment_notification_inbox_payment_reference
        UNIQUE (payment_reference),
    CONSTRAINT uk_wechat_payment_notification_inbox_provider_transaction
        UNIQUE (provider_transaction_id)
);
CREATE INDEX idx_wechat_payment_notification_inbox_status_received
    ON wechat_payment_notification_inbox (status, received_at);

CREATE TABLE payment_attempt_items (
    payment_attempt_item_id INT NOT NULL AUTO_INCREMENT,
    source_cart_item_id INT,
    quantity INT NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    payment_attempt_id INT NOT NULL,
    product_id INT NOT NULL,
    merchant_id INT,
    PRIMARY KEY (payment_attempt_item_id),
    CONSTRAINT fk_payment_attempt_items_payment FOREIGN KEY (payment_attempt_id)
        REFERENCES payment_attempts (payment_attempt_id),
    CONSTRAINT fk_payment_attempt_items_product FOREIGN KEY (product_id) REFERENCES products (product_id),
    CONSTRAINT fk_payment_attempt_items_merchant FOREIGN KEY (merchant_id) REFERENCES merchants (merchant_id)
);
CREATE INDEX idx_payment_attempt_items_payment ON payment_attempt_items (payment_attempt_id);

CREATE TABLE payment_attempt_coupons (
    payment_attempt_coupon_id INT NOT NULL AUTO_INCREMENT,
    discount_amount DECIMAL(12, 2) NOT NULL,
    status VARCHAR(30) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    released_at DATETIME(6),
    payment_attempt_id INT NOT NULL,
    coupon_id INT NOT NULL,
    PRIMARY KEY (payment_attempt_coupon_id),
    CONSTRAINT uk_payment_attempt_coupons_payment_coupon UNIQUE (payment_attempt_id, coupon_id),
    CONSTRAINT fk_payment_attempt_coupons_payment FOREIGN KEY (payment_attempt_id)
        REFERENCES payment_attempts (payment_attempt_id),
    CONSTRAINT fk_payment_attempt_coupons_coupon FOREIGN KEY (coupon_id) REFERENCES coupons (coupon_id)
);
CREATE INDEX idx_payment_attempt_coupons_status ON payment_attempt_coupons (status);

CREATE TABLE merchant_order_groups (
    merchant_order_group_id INT NOT NULL AUTO_INCREMENT,
    product_subtotal DECIMAL(12, 2) NOT NULL,
    merchant_discount DECIMAL(12, 2) NOT NULL,
    platform_discount_allocation DECIMAL(12, 2) NOT NULL,
    customer_paid_allocation DECIMAL(12, 2) NOT NULL,
    commission_amount DECIMAL(12, 2) NOT NULL,
    merchant_receivable DECIMAL(12, 2) NOT NULL,
    status VARCHAR(40) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    order_id INT NOT NULL,
    merchant_id INT NOT NULL,
    PRIMARY KEY (merchant_order_group_id),
    CONSTRAINT uk_merchant_order_groups_order_merchant UNIQUE (order_id, merchant_id),
    CONSTRAINT fk_merchant_order_groups_order FOREIGN KEY (order_id) REFERENCES orders (order_id),
    CONSTRAINT fk_merchant_order_groups_merchant FOREIGN KEY (merchant_id) REFERENCES merchants (merchant_id)
);
CREATE INDEX idx_merchant_order_groups_merchant_created ON merchant_order_groups (merchant_id, created_at);

CREATE TABLE profit_sharing_records (
    profit_sharing_record_id INT NOT NULL AUTO_INCREMENT,
    amount DECIMAL(12, 2) NOT NULL,
    sharing_reference VARCHAR(64) NOT NULL,
    provider_transaction_id VARCHAR(100) NOT NULL,
    status VARCHAR(40) NOT NULL,
    provider_sharing_id VARCHAR(100),
    attempts INT NOT NULL DEFAULT 0,
    last_error LONGTEXT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    merchant_order_group_id INT NOT NULL,
    PRIMARY KEY (profit_sharing_record_id),
    CONSTRAINT uk_profit_sharing_records_reference UNIQUE (sharing_reference),
    CONSTRAINT uk_profit_sharing_records_group UNIQUE (merchant_order_group_id),
    CONSTRAINT fk_profit_sharing_records_group FOREIGN KEY (merchant_order_group_id)
        REFERENCES merchant_order_groups (merchant_order_group_id)
);
CREATE INDEX idx_profit_sharing_records_status_updated ON profit_sharing_records (status, updated_at);

CREATE TABLE platform_subsidy_records (
    platform_subsidy_record_id INT NOT NULL AUTO_INCREMENT,
    amount DECIMAL(12, 2) NOT NULL,
    subsidy_reference VARCHAR(64) NOT NULL,
    provider_transaction_id VARCHAR(100) NOT NULL,
    status VARCHAR(40) NOT NULL,
    provider_subsidy_id VARCHAR(100),
    attempts INT NOT NULL DEFAULT 0,
    last_error LONGTEXT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    merchant_order_group_id INT NOT NULL,
    PRIMARY KEY (platform_subsidy_record_id),
    CONSTRAINT uk_platform_subsidy_records_reference UNIQUE (subsidy_reference),
    CONSTRAINT uk_platform_subsidy_records_group UNIQUE (merchant_order_group_id),
    CONSTRAINT fk_platform_subsidy_records_group FOREIGN KEY (merchant_order_group_id)
        REFERENCES merchant_order_groups (merchant_order_group_id)
);
CREATE INDEX idx_platform_subsidy_records_status_updated ON platform_subsidy_records (status, updated_at);

CREATE TABLE merchant_refund_records (
    merchant_refund_record_id INT NOT NULL AUTO_INCREMENT,
    refund_reference VARCHAR(64) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    reason VARCHAR(80) NOT NULL,
    provider_transaction_id VARCHAR(100) NOT NULL,
    provider_refund_id VARCHAR(100),
    provider_sharing_return_id VARCHAR(100),
    provider_subsidy_return_id VARCHAR(100),
    status VARCHAR(40) NOT NULL,
    provider_status VARCHAR(40),
    attempts INT NOT NULL DEFAULT 0,
    last_error LONGTEXT,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    completed_at DATETIME(6),
    merchant_order_group_id INT NOT NULL,
    PRIMARY KEY (merchant_refund_record_id),
    CONSTRAINT uk_merchant_refund_records_reference UNIQUE (refund_reference),
    CONSTRAINT uk_merchant_refund_records_group UNIQUE (merchant_order_group_id),
    CONSTRAINT fk_merchant_refund_records_group FOREIGN KEY (merchant_order_group_id)
        REFERENCES merchant_order_groups (merchant_order_group_id)
);
CREATE INDEX idx_merchant_refund_records_status_updated ON merchant_refund_records (status, updated_at);

CREATE TABLE audit_events (
    audit_event_id INT NOT NULL AUTO_INCREMENT,
    event_type VARCHAR(80) NOT NULL,
    entity_type VARCHAR(40) NOT NULL,
    entity_reference VARCHAR(100) NOT NULL,
    details LONGTEXT,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (audit_event_id)
);
CREATE INDEX idx_audit_events_entity_created ON audit_events (entity_type, entity_reference, created_at);

CREATE TABLE inventory_reservations (
    inventory_reservation_id INT NOT NULL AUTO_INCREMENT,
    quantity INT NOT NULL,
    status VARCHAR(30) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    released_at DATETIME(6),
    payment_attempt_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY (inventory_reservation_id),
    CONSTRAINT fk_inventory_reservations_payment FOREIGN KEY (payment_attempt_id)
        REFERENCES payment_attempts (payment_attempt_id),
    CONSTRAINT fk_inventory_reservations_product FOREIGN KEY (product_id) REFERENCES products (product_id)
);
CREATE INDEX idx_inventory_reservations_product_status ON inventory_reservations (product_id, status);
CREATE INDEX idx_inventory_reservations_status_expiry ON inventory_reservations (status, expires_at);

CREATE TABLE SPRING_SESSION (
    PRIMARY_ID CHAR(36) NOT NULL,
    SESSION_ID CHAR(36) NOT NULL,
    CREATION_TIME BIGINT NOT NULL,
    LAST_ACCESS_TIME BIGINT NOT NULL,
    MAX_INACTIVE_INTERVAL INT NOT NULL,
    EXPIRY_TIME BIGINT NOT NULL,
    PRINCIPAL_NAME VARCHAR(100),
    CONSTRAINT SPRING_SESSION_PK PRIMARY KEY (PRIMARY_ID)
);
CREATE UNIQUE INDEX SPRING_SESSION_IX1 ON SPRING_SESSION (SESSION_ID);
CREATE INDEX SPRING_SESSION_IX2 ON SPRING_SESSION (EXPIRY_TIME);
CREATE INDEX SPRING_SESSION_IX3 ON SPRING_SESSION (PRINCIPAL_NAME);

CREATE TABLE SPRING_SESSION_ATTRIBUTES (
    SESSION_PRIMARY_ID CHAR(36) NOT NULL,
    ATTRIBUTE_NAME VARCHAR(200) NOT NULL,
    ATTRIBUTE_BYTES BLOB NOT NULL,
    CONSTRAINT SPRING_SESSION_ATTRIBUTES_PK PRIMARY KEY (SESSION_PRIMARY_ID, ATTRIBUTE_NAME),
    CONSTRAINT SPRING_SESSION_ATTRIBUTES_FK FOREIGN KEY (SESSION_PRIMARY_ID)
        REFERENCES SPRING_SESSION (PRIMARY_ID) ON DELETE CASCADE
);
