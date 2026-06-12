package ru.kroblus.my_mall.service.admin;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.entity.Admin;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.dto.AdminDTO;
import ru.kroblus.my_mall.repository.AdminRepository;
import ru.kroblus.my_mall.repository.UserRepository;
import ru.kroblus.my_mall.exception.NotFoundException;


@Service
public class AdminService {

    private final AdminRepository adminRepository;
    private final UserRepository usersRepository;

    public AdminService(final AdminRepository adminRepository,
            final UserRepository usersRepository) {
        this.adminRepository = adminRepository;
        this.usersRepository = usersRepository;
    }

    public List<AdminDTO> findAll() {
        final List<Admin> admins = adminRepository.findAll(Sort.by("adminId"));
        return admins.stream()
                .map(admin -> mapToDTO(admin, new AdminDTO()))
                .toList();
    }

    public AdminDTO get(final Integer adminId) {
        return adminRepository.findById(adminId)
                .map(admin -> mapToDTO(admin, new AdminDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public Integer create(final AdminDTO adminDTO) {
        final Admin admin = new Admin();
        mapToEntity(adminDTO, admin);
        return adminRepository.save(admin).getAdminId();
    }

    public void update(final Integer adminId, final AdminDTO adminDTO) {
        final Admin admin = adminRepository.findById(adminId)
                .orElseThrow(NotFoundException::new);
        mapToEntity(adminDTO, admin);
        adminRepository.save(admin);
    }

    public void delete(final Integer adminId) {
        adminRepository.deleteById(adminId);
    }

    private AdminDTO mapToDTO(final Admin admin, final AdminDTO adminDTO) {
        adminDTO.setAdminId(admin.getAdminId());
        adminDTO.setUser(admin.getUser() == null ? null : admin.getUser().getUserId());
        return adminDTO;
    }

    private Admin mapToEntity(final AdminDTO adminDTO, final Admin admin) {
        final AppUser user = adminDTO.getUser() == null ? null : usersRepository.findById(adminDTO.getUser())
                .orElseThrow(() -> new NotFoundException("user not found"));
        admin.setUser(user);
        return admin;
    }

}
