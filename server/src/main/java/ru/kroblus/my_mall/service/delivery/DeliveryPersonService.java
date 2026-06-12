package ru.kroblus.my_mall.service.delivery;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.kroblus.my_mall.dto.DeliveryPersonDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.DeliveryPerson;
import ru.kroblus.my_mall.repository.DeliveryPersonRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.exception.NotFoundException;


@Service
public class DeliveryPersonService {

    private final DeliveryPersonRepository deliveryPersonRepository;
    private final UserRepository usersRepository;

    public DeliveryPersonService(
            final DeliveryPersonRepository deliveryPersonRepository,
            final UserRepository usersRepository) {
        this.deliveryPersonRepository = deliveryPersonRepository;
        this.usersRepository = usersRepository;
    }

    @Transactional(readOnly = true)
    public List<DeliveryPersonDTO> findAll() {
        return deliveryPersonRepository.findAll(Sort.by("deliveryPersonId")).stream()
                .map(deliveryPerson -> mapToDTO(deliveryPerson, new DeliveryPersonDTO()))
                .toList();
    }

    @Transactional(readOnly = true)
    public DeliveryPersonDTO getByUser(final Integer userId) {
        final AppUser user = usersRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("user not found"));
        final DeliveryPerson deliveryPerson = deliveryPersonRepository.findFirstByUser(user);
        if (deliveryPerson == null) {
            throw new NotFoundException("delivery person not found");
        }
        return mapToDTO(deliveryPerson, new DeliveryPersonDTO());
    }

    public Integer create(final DeliveryPersonDTO deliveryPersonDTO) {
        final DeliveryPerson deliveryPerson = new DeliveryPerson();
        mapToEntity(deliveryPersonDTO, deliveryPerson);
        if (deliveryPerson.getActive() == null) {
            deliveryPerson.setActive(true);
        }
        if (deliveryPerson.getCreatedAt() == null) {
            deliveryPerson.setCreatedAt(OffsetDateTime.now());
        }
        if (deliveryPerson.getTrackingEnabled() == null) {
            deliveryPerson.setTrackingEnabled(false);
        }
        if (deliveryPerson.getTrackingMode() == null || deliveryPerson.getTrackingMode().isBlank()) {
            deliveryPerson.setTrackingMode(DeliveryTrackingService.MODE_GPS);
        }
        return deliveryPersonRepository.save(deliveryPerson).getDeliveryPersonId();
    }

    @Transactional
    public DeliveryPersonDTO updateTracking(
            final Integer deliveryPersonId,
            final Boolean enabled,
            final String mode) {
        final DeliveryPerson deliveryPerson = deliveryPersonRepository.findById(deliveryPersonId)
                .orElseThrow(() -> new NotFoundException("delivery person not found"));
        deliveryPerson.setTrackingEnabled(Boolean.TRUE.equals(enabled));
        deliveryPerson.setTrackingMode(normalizeTrackingMode(mode));
        return mapToDTO(deliveryPersonRepository.save(deliveryPerson), new DeliveryPersonDTO());
    }

    private DeliveryPersonDTO mapToDTO(
            final DeliveryPerson deliveryPerson,
            final DeliveryPersonDTO deliveryPersonDTO) {
        final AppUser user = deliveryPerson.getUser();
        deliveryPersonDTO.setDeliveryPersonId(deliveryPerson.getDeliveryPersonId());
        deliveryPersonDTO.setActive(deliveryPerson.getActive());
        deliveryPersonDTO.setCreatedAt(deliveryPerson.getCreatedAt());
        deliveryPersonDTO.setTrackingEnabled(Boolean.TRUE.equals(deliveryPerson.getTrackingEnabled()));
        deliveryPersonDTO.setTrackingMode(normalizeTrackingMode(deliveryPerson.getTrackingMode()));
        deliveryPersonDTO.setUser(user == null ? null : user.getUserId());
        deliveryPersonDTO.setUserName(formatUserName(user));
        deliveryPersonDTO.setEmail(user == null ? null : user.getEmail());
        deliveryPersonDTO.setPhoneNumber(user == null ? null : user.getPhoneNumber());
        return deliveryPersonDTO;
    }

    private DeliveryPerson mapToEntity(
            final DeliveryPersonDTO deliveryPersonDTO,
            final DeliveryPerson deliveryPerson) {
        deliveryPerson.setActive(deliveryPersonDTO.getActive());
        deliveryPerson.setCreatedAt(deliveryPersonDTO.getCreatedAt());
        deliveryPerson.setTrackingEnabled(deliveryPersonDTO.getTrackingEnabled());
        deliveryPerson.setTrackingMode(normalizeTrackingMode(deliveryPersonDTO.getTrackingMode()));
        final AppUser user = deliveryPersonDTO.getUser() == null ? null
                : usersRepository.findById(deliveryPersonDTO.getUser())
                        .orElseThrow(() -> new NotFoundException("user not found"));
        deliveryPerson.setUser(user);
        return deliveryPerson;
    }

    private String normalizeTrackingMode(final String mode) {
        return "Demo".equalsIgnoreCase(mode) ? DeliveryTrackingService.MODE_DEMO : DeliveryTrackingService.MODE_GPS;
    }

    private String formatUserName(final AppUser user) {
        if (user == null) return null;
        final String fullName = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return fullName.isBlank() ? user.getEmail() : fullName;
    }

}
