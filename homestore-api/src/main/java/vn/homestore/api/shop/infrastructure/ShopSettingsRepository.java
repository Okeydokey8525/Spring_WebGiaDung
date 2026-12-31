package vn.homestore.api.shop.infrastructure;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.homestore.api.shop.domain.ShopSettings;

import java.util.Optional;

public interface ShopSettingsRepository extends JpaRepository<ShopSettings, Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ShopSettings s WHERE s.id = 1")
    Optional<ShopSettings> lockSettings();
}
