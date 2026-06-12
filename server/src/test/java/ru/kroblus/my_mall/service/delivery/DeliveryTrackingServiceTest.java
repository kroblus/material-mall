package ru.kroblus.my_mall.service.delivery;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.dto.response.DeliveryTrackingDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryLocationPoint;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.repository.DeliveryLocationPointRepository;
import ru.kroblus.my_mall.repository.DeliveryPackageRepository;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;

@ExtendWith(MockitoExtension.class)
class DeliveryTrackingServiceTest {

    @Mock private DeliveryPersonRepository deliveryPersonRepository;
    @Mock private DeliveryPackageRepository deliveryPackageRepository;
    @Mock private DeliveryLocationPointRepository deliveryLocationPointRepository;

    @InjectMocks private DeliveryTrackingService deliveryTrackingService;

    @Test
    void trackingUsesOnlyLocationsBetweenAssignmentAndDelivery() {
        final OffsetDateTime assignedAt = OffsetDateTime.now().minusHours(2);
        final OffsetDateTime deliveredAt = OffsetDateTime.now().minusHours(1);
        final DeliveryPerson deliveryPerson = deliveryPerson(9, "driver@example.com");
        final DeliveryPackage deliveryPackage = new DeliveryPackage();
        deliveryPackage.setDeliveryPackageId(31);
        deliveryPackage.setDeliveryPerson(deliveryPerson);
        deliveryPackage.setAssignedAt(assignedAt);
        deliveryPackage.setDeliveredAt(deliveredAt);
        final DeliveryLocationPoint firstPoint = locationPoint(1, deliveryPerson, "31.2304000", "121.4737000", assignedAt.plusMinutes(10));
        final DeliveryLocationPoint lastPoint = locationPoint(2, deliveryPerson, "31.2310000", "121.4740000", deliveredAt);

        when(deliveryPackageRepository.findById(31)).thenReturn(Optional.of(deliveryPackage));
        when(deliveryLocationPointRepository.findAllByDeliveryPersonAndRecordedAtBetweenOrderByRecordedAtAsc(
                deliveryPerson,
                assignedAt,
                deliveredAt
        )).thenReturn(List.of(firstPoint, lastPoint));

        final DeliveryTrackingDTO tracking = deliveryTrackingService.getPackageTracking(31);

        assertThat(tracking.getLocations()).hasSize(2);
        assertThat(tracking.getLatestLocation().getDeliveryLocationPointId()).isEqualTo(2);
        assertThat(tracking.getAssignedAt()).isEqualTo(assignedAt);
        assertThat(tracking.getDeliveredAt()).isEqualTo(deliveredAt);
        verify(deliveryLocationPointRepository).findAllByDeliveryPersonAndRecordedAtBetweenOrderByRecordedAtAsc(
                deliveryPerson,
                assignedAt,
                deliveredAt
        );
    }

    @Test
    void unassignedPackageReturnsEmptyTrackingWithoutReadingCoordinates() {
        final DeliveryPackage deliveryPackage = new DeliveryPackage();
        deliveryPackage.setDeliveryPackageId(31);
        when(deliveryPackageRepository.findById(31)).thenReturn(Optional.of(deliveryPackage));

        final DeliveryTrackingDTO tracking = deliveryTrackingService.getPackageTracking(31);

        assertThat(tracking.getDeliveryPackageId()).isEqualTo(31);
        assertThat(tracking.getDeliveryPersonId()).isNull();
        assertThat(tracking.getLatestLocation()).isNull();
        assertThat(tracking.getLocations()).isEmpty();
        verify(deliveryLocationPointRepository, never())
                .findAllByDeliveryPersonAndRecordedAtBetweenOrderByRecordedAtAsc(any(), any(), any());
    }

    @Test
    void cleanupDeletesCoordinatesOlderThanThirtyDays() {
        when(deliveryLocationPointRepository.deleteDeliveredCoordinatesBefore(any())).thenReturn(4);

        assertThat(deliveryTrackingService.purgeExpiredLocations()).isEqualTo(4);

        final ArgumentCaptor<OffsetDateTime> cutoff = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(deliveryLocationPointRepository).deleteDeliveredCoordinatesBefore(cutoff.capture());
        assertThat(cutoff.getValue()).isBefore(OffsetDateTime.now().minusDays(29));
        assertThat(cutoff.getValue()).isAfter(OffsetDateTime.now().minusDays(31));
    }

    private DeliveryPerson deliveryPerson(final Integer id, final String email) {
        final AppUser user = new AppUser();
        user.setEmail(email);
        final DeliveryPerson deliveryPerson = new DeliveryPerson();
        deliveryPerson.setDeliveryPersonId(id);
        deliveryPerson.setUser(user);
        deliveryPerson.setTrackingEnabled(true);
        deliveryPerson.setTrackingMode(DeliveryTrackingService.MODE_GPS);
        return deliveryPerson;
    }

    private DeliveryLocationPoint locationPoint(
            final Integer id,
            final DeliveryPerson deliveryPerson,
            final String latitude,
            final String longitude,
            final OffsetDateTime recordedAt) {
        final DeliveryLocationPoint locationPoint = new DeliveryLocationPoint();
        locationPoint.setDeliveryLocationPointId(id);
        locationPoint.setDeliveryPerson(deliveryPerson);
        locationPoint.setLatitude(new BigDecimal(latitude));
        locationPoint.setLongitude(new BigDecimal(longitude));
        locationPoint.setSource(DeliveryTrackingService.MODE_GPS);
        locationPoint.setRecordedAt(recordedAt);
        return locationPoint;
    }
}
