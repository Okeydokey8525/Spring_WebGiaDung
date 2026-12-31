package vn.homestore.api.cart.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.cart.domain.CartItem;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    List<CartItem> findAllByCartIdOrderByCreatedAtAsc(Long cartId);
    Optional<CartItem> findByCartIdAndVariantId(Long cartId, Long variantId);
    Optional<CartItem> findByIdAndCartId(Long id, Long cartId);
    void deleteAllByCartId(Long cartId);
    void deleteAllByCartIdAndIdIn(Long cartId, List<Long> ids);
    void deleteByIdAndCartId(Long id, Long cartId);
}
