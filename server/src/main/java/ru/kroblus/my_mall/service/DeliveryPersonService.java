package ru.kroblus.my_mall.service;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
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

    public List<DeliveryPersonDTO> findAll() {
        return deliveryPersonRepository.findAll(Sort.by("deliveryPersonId")).stream()
                .map(deliveryPerson -> mapToDTO(deliveryPerson, new DeliveryPersonDTO()))
                .toList();
    }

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
        return deliveryPersonRepository.save(deliveryPerson).getDeliveryPersonId();
    }

    private DeliveryPersonDTO mapToDTO(
            final DeliveryPerson deliveryPerson,
            final DeliveryPersonDTO deliveryPersonDTO) {
        final AppUser user = deliveryPerson.getUser();
        deliveryPersonDTO.setDeliveryPersonId(deliveryPerson.getDeliveryPersonId());
        deliveryPersonDTO.setActive(deliveryPerson.getActive());
        deliveryPersonDTO.setCreatedAt(deliveryPerson.getCreatedAt());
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
        final AppUser user = deliveryPersonDTO.getUser() == null ? null
                : usersRepository.findById(deliveryPersonDTO.getUser())
                        .orElseThrow(() -> new NotFoundException("user not found"));
        deliveryPerson.setUser(user);
        return deliveryPerson;
    }

    private String formatUserName(final AppUser user) {
        if (user == null) return null;
        final String fullName = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return fullName.isBlank() ? user.getEmail() : fullName;
    }

}
