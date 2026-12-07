package com.openshelf;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class OpenShelfApplication {
    public static void main(String[] args) {
        SpringApplication.run(OpenShelfApplication.class, args);
    }
}
