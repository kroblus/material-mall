package ru.kroblus.my_mall.repository;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.kroblus.my_mall.entity.AuditEvent;

public interface AuditEventRepository extends JpaRepository<AuditEvent, Integer> {

    List<AuditEvent> findAllByEntityReferenceInOrderByCreatedAtDesc(Collection<String> entityReferences);
}
