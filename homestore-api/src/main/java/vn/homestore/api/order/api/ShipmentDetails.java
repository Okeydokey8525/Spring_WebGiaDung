package vn.homestore.api.order.api;

import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.ShippingCarrier;

public record ShipmentDetails(
        ShippingCarrier carrier, String carrierName, String trackingCode, int revision, String batch
) {
    public static ShipmentDetails from(Order order) {
        return new ShipmentDetails(order.getShippingCarrier(), order.getShippingCarrierName(),
                order.getTrackingCode(), order.getShipmentRevision(), order.getShipmentBatch());
    }
}
