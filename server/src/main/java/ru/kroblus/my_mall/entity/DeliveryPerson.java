package ru.kroblus.my_mall.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;


@Entity
@Table(name = "delivery_people")
@Getter
@Setter
public class DeliveryPerson {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer deliveryPersonId;

    @Column(nullable = false)
    private Boolean active;

    @Column
    private OffsetDateTime createdAt;

    @Column
    private Boolean trackingEnabled;

    @Column(length = 20)
    private String trackingMode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @OneToMany(mappedBy = "deliveryPerson")
    private Set<DeliveryPackage> deliveryPackages;

    @OneToMany(mappedBy = "deliveryPerson")
    private Set<DeliveryLocationPoint> locationPoints;

}
