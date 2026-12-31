package vn.homestore.api.identity.infrastructure;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM UserAccount a WHERE a.id = :id")
    Optional<UserAccount> lockAccount(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM UserAccount a WHERE a.email = :email")
    Optional<UserAccount> lockAccountByEmail(String email);

    boolean existsByEmail(String email);

    List<UserAccount> findAllByRoleInOrderByIdAsc(Collection<UserRole> roles);

    /** Changes to accounts wait for each other here, so two owners cannot remove one another at the same moment. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM UserAccount a WHERE a.role = vn.homestore.api.identity.domain.UserRole.ADMIN AND a.active = true ORDER BY a.id")
    List<UserAccount> lockActiveOwners();
}
