package vn.homestore.api.order.infrastructure;

import org.springframework.mail.MailPreparationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.shop.api.PublicShopResponse;
import vn.homestore.api.shop.api.ShopPolicyController.Kind;
import vn.homestore.api.shop.application.ShopPolicyService;
import vn.homestore.api.shop.application.ShopSettingsService;

import java.math.BigDecimal;
import java.util.List;

@Component
public class OrderEmailDetails {
    public record Line(String name, String variant, String sku, int quantity, BigDecimal price, BigDecimal total) {}
    public record Summary(List<Line> lines, String currency, BigDecimal subtotal, BigDecimal discount,
                          PaymentMethod payment, PublicShopResponse shop, List<Kind> publishedPolicies) {}

    private final OrderRepository orders;
    private final OrderItemRepository items;
    private final ShopSettingsService shop;
    private final ShopPolicyService policies;

    public OrderEmailDetails(OrderRepository orders, OrderItemRepository items, ShopSettingsService shop,
                             ShopPolicyService policies) {
        this.orders = orders;
        this.items = items;
        this.shop = shop;
        this.policies = policies;
    }

    @Transactional(readOnly = true)
    public Summary load(long orderId) {
        var order = orders.findById(orderId)
                .orElseThrow(() -> new MailPreparationException("Order email references a missing order"));
        var lines = items.findAllByOrderIdOrderById(orderId).stream()
                .map(item -> new Line(item.getProductName(), item.getVariantTitle(), item.getSku(),
                        item.getQuantity(), item.getUnitPrice(), item.getLineTotal())).toList();
        return new Summary(lines, order.getCurrency(), order.getSubtotal(), order.getDiscountAmount(),
                order.getPaymentMethod(), shop.publicInfo(), policies.published().stream().map(policy -> policy.kind()).toList());
    }
}
