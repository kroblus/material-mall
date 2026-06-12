package ru.kroblus.my_mall.service.delivery;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.request.DeliveryLocationRequest;
import ru.kroblus.my_mall.dto.response.DeliveryLocationPointDTO;
import ru.kroblus.my_mall.dto.response.DeliveryTrackingDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryLocationPoint;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.DeliveryLocationPointRepository;
import ru.kroblus.my_mall.repository.DeliveryPackageRepository;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;


@Service
public class DeliveryTrackingService {

    public static final String MODE_GPS = "Gps";
    public static final String MODE_DEMO = "Demo";

    private static final BigDecimal MIN_LATITUDE = BigDecimal.valueOf(-90);
    private static final BigDecimal MAX_LATITUDE = BigDecimal.valueOf(90);
    private static final BigDecimal MIN_LONGITUDE = BigDecimal.valueOf(-180);
    private static final BigDecimal MAX_LONGITUDE = BigDecimal.valueOf(180);

    private final DeliveryPersonRepository deliveryPersonRepository;
    private final DeliveryPackageRepository deliveryPackageRepository;
    private final DeliveryLocationPointRepository deliveryLocationPointRepository;

    public DeliveryTrackingService(
            final DeliveryPersonRepository deliveryPersonRepository,
            final DeliveryPackageRepository deliveryPackageRepository,
            final DeliveryLocationPointRepository deliveryLocationPointRepository) {
        this.deliveryPersonRepository = deliveryPersonRepository;
        this.deliveryPackageRepository = deliveryPackageRepository;
        this.deliveryLocationPointRepository = deliveryLocationPointRepository;
    }

    @Transactional
    public DeliveryLocationPointDTO recordLocation(
            final Integer deliveryPersonId,
            final DeliveryLocationRequest request) {
        final DeliveryPerson deliveryPerson = getDeliveryPerson(deliveryPersonId);
        if (!Boolean.TRUE.equals(deliveryPerson.getActive())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "delivery person is not active");
        }
        if (!Boolean.TRUE.equals(deliveryPerson.getTrackingEnabled())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "location sharing is disabled");
        }

        final String source = normalizeMode(request == null ? null : request.getSource());
        if (!source.equals(normalizeMode(deliveryPerson.getTrackingMode()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "location source does not match tracking mode");
        }
        validateCoordinate(request == null ? null : request.getLatitude(), MIN_LATITUDE, MAX_LATITUDE, "latitude");
        validateCoordinate(request == null ? null : request.getLongitude(), MIN_LONGITUDE, MAX_LONGITUDE, "longitude");
        if (request.getAccuracyMeters() != null && request.getAccuracyMeters() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "accuracy must not be negative");
        }

        final DeliveryLocationPoint locationPoint = new DeliveryLocationPoint();
        locationPoint.setDeliveryPerson(deliveryPerson);
        locationPoint.setLatitude(request.getLatitude());
        locationPoint.setLongitude(request.getLongitude());
        locationPoint.setAccuracyMeters(request.getAccuracyMeters());
        locationPoint.setSource(source);
        locationPoint.setRecordedAt(OffsetDateTime.now());
        return mapToDTO(deliveryLocationPointRepository.save(locationPoint));
    }

    @Transactional(readOnly = true)
    public DeliveryTrackingDTO getPackageTracking(final Integer deliveryPackageId) {
        final DeliveryPackage deliveryPackage = deliveryPackageRepository.findById(deliveryPackageId)
                .orElseThrow(() -> new NotFoundException("delivery package not found"));
        final DeliveryPerson deliveryPerson = deliveryPackage.getDeliveryPerson();
        if (deliveryPerson == null || deliveryPackage.getAssignedAt() == null) {
            return new DeliveryTrackingDTO(
                    deliveryPackageId,
                    null,
                    null,
                    false,
                    null,
                    deliveryPackage.getAssignedAt(),
                    deliveryPackage.getDeliveredAt(),
                    null,
                    List.of()
            );
        }

        final OffsetDateTime to = deliveryPackage.getDeliveredAt() == null
                ? OffsetDateTime.now()
                : deliveryPackage.getDeliveredAt();
        final List<DeliveryLocationPointDTO> locations = deliveryLocationPointRepository
                .findAllByDeliveryPersonAndRecordedAtBetweenOrderByRecordedAtAsc(
                        deliveryPerson,
                        deliveryPackage.getAssignedAt(),
                        to
                ).stream()
                .map(this::mapToDTO)
                .toList();
        final DeliveryLocationPointDTO latestLocation = locations.isEmpty()
                ? null
                : locations.get(locations.size() - 1);

        return new DeliveryTrackingDTO(
                deliveryPackageId,
                deliveryPerson.getDeliveryPersonId(),
                formatUserName(deliveryPerson.getUser()),
                Boolean.TRUE.equals(deliveryPerson.getTrackingEnabled()),
                normalizeMode(deliveryPerson.getTrackingMode()),
                deliveryPackage.getAssignedAt(),
                deliveryPackage.getDeliveredAt(),
                latestLocation,
                locations
        );
    }

    public String normalizeMode(final String mode) {
        final String value = mode == null ? "" : mode.trim().toLowerCase(Locale.ROOT);
        return switch (value) {
            case "demo" -> MODE_DEMO;
            case "", "gps" -> MODE_GPS;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid tracking mode");
        };
    }

    @Transactional
    public int purgeExpiredLocations() {
        return deliveryLocationPointRepository.deleteDeliveredCoordinatesBefore(
                OffsetDateTime.now().minus(30, ChronoUnit.DAYS));
    }

    private DeliveryPerson getDeliveryPerson(final Integer deliveryPersonId) {
        return deliveryPersonRepository.findById(deliveryPersonId)
                .orElseThrow(() -> new NotFoundException("delivery person not found"));
    }

    private void validateCoordinate(
            final BigDecimal value,
            final BigDecimal minimum,
            final BigDecimal maximum,
            final String label) {
        if (value == null || value.compareTo(minimum) < 0 || value.compareTo(maximum) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid " + label);
        }
    }

    private DeliveryLocationPointDTO mapToDTO(final DeliveryLocationPoint locationPoint) {
        return new DeliveryLocationPointDTO(
                locationPoint.getDeliveryLocationPointId(),
                locationPoint.getLatitude(),
                locationPoint.getLongitude(),
                locationPoint.getAccuracyMeters(),
                locationPoint.getSource(),
                locationPoint.getRecordedAt()
        );
    }

    private String formatUserName(final AppUser user) {
        if (user == null) return null;
        final String fullName = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return fullName.isBlank() ? user.getEmail() : fullName;
    }

}
