package vn.homestore.api.identity.api;

import vn.homestore.api.identity.domain.UserRole;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminCustomerResponse(
        Long id,
        String fullName,
        String email,
        UserRole role,
        boolean active,
        long totalOrders,
        BigDecimal totalSpent,
        LocalDateTime createdAt
) {
}
