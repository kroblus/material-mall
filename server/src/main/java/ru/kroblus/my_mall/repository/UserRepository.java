package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AppUser;


public interface UserRepository extends JpaRepository<AppUser, Integer> {

    boolean existsByEmailIgnoreCase(String email);

    AppUser findByEmail(String email);

    AppUser findFirstByEmailIgnoreCase(String email);

}
