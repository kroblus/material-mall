package ru.kroblus.my_mall;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;


@SpringBootApplication
@EnableScheduling
public class MyMallApplication {

    public static void main(final String[] args) {
        SpringApplication.run(MyMallApplication.class, args);
    }

}
