package vn.homestore.api.identity.api;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Customer accounts only; accounts that open the admin site are at /admin/staff. */
public record AdminCustomerResponse(List<Account> items, long total) {

    /** @param totalSpent without cancelled orders */
    public record Account(
            Long id,
            String fullName,
            String email,
            boolean active,
            long totalOrders,
            BigDecimal totalSpent,
            LocalDateTime createdAt
    ) {
    }
}
