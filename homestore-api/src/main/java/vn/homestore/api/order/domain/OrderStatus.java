package vn.homestore.api.order.domain;

public enum OrderStatus {
    PENDING,
    CONFIRMED,
    PROCESSING,
    SHIPPED,
    DELIVERED,
    CANCELLED;

    /**
     * Orders only move forward (steps may be skipped). DELIVERED and CANCELLED are final.
     */
    public boolean canTransitionTo(OrderStatus target) {
        if (target == this) {
            return true;
        }
        if (this == DELIVERED || this == CANCELLED) {
            return false;
        }
        return target == CANCELLED || target.ordinal() > ordinal();
    }

    public boolean isBeforeShipping() {
        return this == PENDING || this == CONFIRMED || this == PROCESSING;
    }
}
