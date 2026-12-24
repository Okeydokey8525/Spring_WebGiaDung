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
                && orderStatus != OrderStatus.CANCELLED && shippingFeeConfirmed;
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
