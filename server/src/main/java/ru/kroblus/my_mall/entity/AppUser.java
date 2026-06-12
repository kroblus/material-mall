package ru.kroblus.my_mall.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;


@Entity
@Table(name = "users")
@Getter
@Setter
public class AppUser {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer userId;

    @Column(length = 50)
    private String firstName;

    @Column(length = 50)
    private String lastName;

    @Column(unique = true, length = 100)
    private String email;

    @Column
    private String password;

    @Column(columnDefinition = "longtext")
    private String address;

    @Column(length = 15)
    private String phoneNumber;

    @Column
    private OffsetDateTime createdAt;

    @Column(nullable = false)
    private Boolean emailVerified = false;

    @Column
    private OffsetDateTime emailVerifiedAt;

    @OneToMany(mappedBy = "user")
    private Set<Cart> userCartses;

    @OneToMany(mappedBy = "user")
    private Set<Order> userOrderses;

    @OneToMany(mappedBy = "user")
    private Set<ProductReview> userUserReviewses;

    @OneToMany(mappedBy = "user")
    private Set<ProductFavorite> userFavorites;

    @OneToMany(mappedBy = "user")
    private Set<ProductHistory> userHistory;

    @OneToMany(mappedBy = "user")
    private Set<Admin> userAdmins;

    @OneToMany(mappedBy = "user")
    private Set<Merchant> userMerchants;

    @OneToMany(mappedBy = "user")
    private Set<DeliveryPerson> userDeliveryPeople;

}
