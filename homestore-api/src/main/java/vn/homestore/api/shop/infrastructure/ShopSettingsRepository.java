package vn.homestore.api.shop.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.shop.domain.ShopSettings;

public interface ShopSettingsRepository extends JpaRepository<ShopSettings, Integer> {
}
