# My Mall Backend

Spring Boot backend for the mall frontend in the repository root.

## Development

Update your local database connection by providing environment variables for `JDBC_DATABASE_URL`,
`JDBC_DATABASE_USERNAME`, and `JDBC_DATABASE_PASSWORD`. For example, set `JDBC_DATABASE_PASSWORD=123456` if that is your
local MySQL password.

After starting the application it is accessible under `localhost:8080`.

To rebuild the local development database from scratch:

1. Run `scripts/reset-schema.sql` against the `mall` database.
2. Start the Spring Boot app once so Hibernate recreates the schema.
3. Run `scripts/seed-demo-data.sql` to load demo users, merchants, categories, products, and reviews.

Seeded login examples use password `password`:

- `admin@example.com`
- `merchant@example.com`
- `buyer@example.com`

## Build

The application can be built using the following command:

```
mvnw clean package
```

Start your application with the following command - here with the profile `production`:

```
java -Dspring.profiles.active=production -jar ./target/my-mall-0.0.1-SNAPSHOT.jar
```

If required, a Docker image can be created with the Spring Boot plugin. Add `SPRING_PROFILES_ACTIVE=production` as
environment variable when running the container.

```
mvnw spring-boot:build-image -Dspring-boot.build-image.imageName=ru.kroblus/my-mall
```
