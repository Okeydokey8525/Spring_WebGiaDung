package vn.homestore.api.cart.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.cart.domain.Cart;

import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {
    Optional<Cart> findBySessionToken(String sessionToken);
    Optional<Cart> findByUserId(Long userId);
    boolean existsBySessionToken(String sessionToken);
}
