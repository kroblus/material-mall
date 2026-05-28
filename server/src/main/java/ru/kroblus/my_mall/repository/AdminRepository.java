package ru.kroblus.my_mall.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.Admin;
import ru.kroblus.my_mall.entity.AppUser;


public interface AdminRepository extends JpaRepository<Admin, Integer> {

    Admin findFirstByUser(AppUser users);

}
