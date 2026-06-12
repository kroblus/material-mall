package ru.kroblus.my_mall.integration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest(properties = {
        "spring.flyway.baseline-on-migrate=false",
        "app.wechat-pay.enabled=false",
        "spring.task.scheduling.enabled=false"
})
@Testcontainers(disabledWithoutDocker = true)
class FlywaySchemaContainerTest {

    @Container
    private static final MySQLContainer<?> MYSQL = new MySQLContainer<>("mysql:8.4")
            .withDatabaseName("mall")
            .withUsername("mall")
            .withPassword("mall");

    @DynamicPropertySource
    static void configureDatasource(final DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", MYSQL::getJdbcUrl);
        registry.add("spring.datasource.username", MYSQL::getUsername);
        registry.add("spring.datasource.password", MYSQL::getPassword);
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void emptyMysqlDatabaseMigratesAndValidatesGovernanceSchema() {
        assertThat(MYSQL.isRunning()).isTrue();
        assertThat(jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM flyway_schema_history WHERE success = 1",
                Integer.class)).isEqualTo(1);

        final List<String> tables = jdbcTemplate.queryForList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE()",
                String.class);

        assertThat(tables).contains(
                "users",
                "products",
                "notifications",
                "payment_attempts",
                "merchant_order_groups",
                "profit_sharing_records",
                "platform_subsidy_records",
                "merchant_refund_records",
                "inventory_reservations",
                "SPRING_SESSION",
                "SPRING_SESSION_ATTRIBUTES");

        assertThat(indexCount("merchant_refund_records", "idx_merchant_refund_records_status_updated"))
                .isEqualTo(1);
        assertThat(indexCount("inventory_reservations", "idx_inventory_reservations_status_expiry"))
                .isEqualTo(1);
        assertThat(nonUnique("merchant_refund_records", "uk_merchant_refund_records_group"))
                .isZero();
    }

    private int indexCount(final String tableName, final String indexName) {
        return jdbcTemplate.queryForObject("""
                SELECT COUNT(DISTINCT index_name)
                FROM information_schema.statistics
                WHERE table_schema = DATABASE()
                  AND table_name = ?
                  AND index_name = ?
                """, Integer.class, tableName, indexName);
    }

    private long nonUnique(final String tableName, final String indexName) {
        return jdbcTemplate.queryForObject("""
                SELECT MIN(non_unique)
                FROM information_schema.statistics
                WHERE table_schema = DATABASE()
                  AND table_name = ?
                  AND index_name = ?
                """, Long.class, tableName, indexName);
    }
}
