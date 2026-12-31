package vn.homestore.api.order.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_number", nullable = false, length = 32, unique = true)
    private String orderNumber;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "customer_name", nullable = false, length = 120)
    private String customerName;

    @Column(name = "customer_email", length = 320)
    private String customerEmail;

    @Column(name = "customer_phone", nullable = false, length = 20)
    private String customerPhone;

    @Column(name = "shipping_address_line1", nullable = false, length = 255)
    private String shippingAddressLine1;

    @Column(name = "shipping_ward", length = 100)
    private String shippingWard;

    @Column(name = "shipping_district", length = 100)
    private String shippingDistrict;

    @Column(name = "shipping_province", nullable = false, length = 100)
    private String shippingProvince;

    @Column(name = "shipping_country", nullable = false, length = 2)
    private String shippingCountry;

    @Column(name = "delivery_latitude", precision = 9, scale = 6, updatable = false)
    private BigDecimal deliveryLatitude;

    @Column(name = "delivery_longitude", precision = 9, scale = 6, updatable = false)
    private BigDecimal deliveryLongitude;

    public void recordDeliveryPoint(BigDecimal latitude, BigDecimal longitude) {
        this.deliveryLatitude = latitude;
        this.deliveryLongitude = longitude;
    }

    public BigDecimal getDeliveryLatitude() {
        return deliveryLatitude;
    }

    public BigDecimal getDeliveryLongitude() {
        return deliveryLongitude;
    }

    @Enumerated(EnumType.STRING)
    @Column(name = "shipping_carrier", length = 24)
    private ShippingCarrier shippingCarrier;

    @Column(name = "shipping_carrier_name", length = 80)
    private String shippingCarrierName;

    @Column(name = "tracking_code", length = 64)
    private String trackingCode;

    @Column(name = "shipment_revision", nullable = false)
    private int shipmentRevision;

    @Column(name = "shipment_batch", length = 36)
    private String shipmentBatch;

    @Column(name = "order_notes", length = 500)
    private String orderNotes;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 30)
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 30)
    private PaymentStatus paymentStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "order_status", nullable = false, length = 30)
    private OrderStatus orderStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "source", nullable = false, length = 10, updatable = false)
    private OrderSource source = OrderSource.WEB;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal subtotal;

    @Column(name = "shipping_fee", nullable = false, precision = 19, scale = 2)
    private BigDecimal shippingFee;

    /** False until the shop has quoted the fee; a fee of zero is only "free" once this is true. */
    @Column(name = "shipping_fee_confirmed", nullable = false)
    private boolean shippingFeeConfirmed;

    @Column(name = "checkout_key", length = 64, updatable = false)
    private String checkoutKey;

    @Column(name = "checkout_session", length = 36, updatable = false)
    private String checkoutSession;

    public void bindCheckoutSession(String checkoutSession) {
        this.checkoutSession = checkoutSession;
    }

    public boolean belongsToCheckout(Long userId, String checkoutSession) {
        if (this.userId != null) return this.userId.equals(userId);
        return userId == null && this.checkoutSession != null && this.checkoutSession.equals(checkoutSession);
    }

    @Column(name = "discount_amount", nullable = false, precision = 19, scale = 2)
    private BigDecimal discountAmount;

    @Column(name = "total_amount", nullable = false, precision = 19, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected Order() {
    }

    public Order(
            String orderNumber,
            Long userId,
            String customerName,
            String customerEmail,
            String customerPhone,
            String shippingAddressLine1,
            String shippingWard,
            String shippingDistrict,
            String shippingProvince,
            String shippingCountry,
            String orderNotes,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            OrderStatus orderStatus,
            String currency,
            BigDecimal subtotal,
            BigDecimal shippingFee,
            BigDecimal discountAmount,
            BigDecimal totalAmount,
            String checkoutKey
    ) {
        this.orderNumber = orderNumber;
        this.userId = userId;
        this.customerName = customerName;
        this.customerEmail = customerEmail;
        this.customerPhone = customerPhone;
        this.shippingAddressLine1 = shippingAddressLine1;
        this.shippingWard = shippingWard;
        this.shippingDistrict = shippingDistrict;
        this.shippingProvince = shippingProvince;
        this.shippingCountry = shippingCountry != null && !shippingCountry.isBlank() ? shippingCountry : "VN";
        this.orderNotes = orderNotes;
        this.paymentMethod = paymentMethod != null ? paymentMethod : PaymentMethod.COD;
        this.paymentStatus = paymentStatus != null ? paymentStatus : PaymentStatus.PENDING;
        this.orderStatus = orderStatus != null ? orderStatus : OrderStatus.PENDING;
        this.currency = currency != null && !currency.isBlank() ? currency : "VND";
        this.subtotal = subtotal != null ? subtotal : BigDecimal.ZERO;
        this.shippingFee = shippingFee != null ? shippingFee : BigDecimal.ZERO;
        this.discountAmount = discountAmount != null ? discountAmount : BigDecimal.ZERO;
        this.totalAmount = totalAmount != null ? totalAmount : BigDecimal.ZERO;
        this.checkoutKey = checkoutKey;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    public void updateStatus(OrderStatus newOrderStatus, PaymentStatus newPaymentStatus) {
        if (newOrderStatus != null) {
            this.orderStatus = newOrderStatus;
        }
        if (newPaymentStatus != null) {
            this.paymentStatus = newPaymentStatus;
        }
        this.updatedAt = LocalDateTime.now();
    }

    public void recordShipment(ShippingCarrier carrier, String carrierName, String trackingCode) {
        this.shippingCarrier = carrier;
        this.shippingCarrierName = carrierName;
        this.trackingCode = trackingCode;
        this.shipmentRevision++;
        this.updatedAt = LocalDateTime.now();
    }

    public void handOver(String batch) {
        this.shipmentBatch = batch;
        updateStatus(OrderStatus.SHIPPED, null);
    }

    public void identifyManualSource(OrderSource source) {
        this.source = source;
    }

    public OrderSource getSource() {
        return source;
    }

    public ShippingCarrier getShippingCarrier() { return shippingCarrier; }

    public String getShippingCarrierName() { return shippingCarrierName; }

    public String getTrackingCode() { return trackingCode; }

    public int getShipmentRevision() { return shipmentRevision; }

    public String getShipmentBatch() { return shipmentBatch; }

    public void confirmShippingFee(BigDecimal fee) {
        this.shippingFee = fee;
        this.shippingFeeConfirmed = true;
        this.totalAmount = subtotal.add(fee).subtract(discountAmount);
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getOrderNumber() {
        return orderNumber;
    }

    public Long getUserId() {
        return userId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public String getCustomerEmail() {
        return customerEmail;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public String getShippingAddressLine1() {
        return shippingAddressLine1;
    }

    public String getShippingWard() {
        return shippingWard;
    }

    public String getShippingDistrict() {
        return shippingDistrict;
    }

    public String getShippingProvince() {
        return shippingProvince;
    }

    public String getShippingCountry() {
        return shippingCountry;
    }

    public String getOrderNotes() {
        return orderNotes;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public OrderStatus getOrderStatus() {
        return orderStatus;
    }

    public String getCurrency() {
        return currency;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public BigDecimal getShippingFee() {
        return shippingFee;
    }

    /** Before the shop quotes the shipping fee the total is not final, so the customer must not pay yet. */
    public boolean isWaitingForTransfer() {
        return paymentMethod == PaymentMethod.BANK_TRANSFER && paymentStatus == PaymentStatus.PENDING
                && orderStatus != OrderStatus.PENDING && orderStatus != OrderStatus.CANCELLED && shippingFeeConfirmed;
    }

    public boolean isShippingFeeConfirmed() {
        return shippingFeeConfirmed;
    }

    public BigDecimal getDiscountAmount() {
        return discountAmount;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
