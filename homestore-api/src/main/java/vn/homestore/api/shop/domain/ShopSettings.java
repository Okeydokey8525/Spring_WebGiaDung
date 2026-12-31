package vn.homestore.api.shop.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

/** The only row is created by the migration. A null means the owner has not given it, so the web leaves it out. */
@Entity
@Table(name = "shop_settings")
public class ShopSettings {

    public static final int ONLY_ID = 1;

    @Id
    private Integer id;

    @Column(length = 15)
    private String phone;

    @Column(length = 15)
    private String zalo;

    /** Always https://m.me/... so one tap opens the chat. */
    @Column(name = "messenger_url", length = 200)
    private String messengerUrl;

    @Column(length = 200)
    private String address;

    @Column(name = "opening_hours", length = 100)
    private String openingHours;

    @Column(name = "owner_name", length = 100)
    private String ownerName;

    @Column(name = "tax_code", length = 20)
    private String taxCode;

    @Column(name = "bank_name", length = 60)
    private String bankName;

    @Column(name = "bank_account_number", length = 30)
    private String bankAccountNumber;

    @Column(name = "bank_account_name", length = 100)
    private String bankAccountName;

    @Column(name = "transfer_qr_url", length = 500)
    private String transferQrUrl;

    /** One promise per line. */
    @Column(length = 1000)
    private String promises;

    @Column(name = "footer_settings", columnDefinition = "NVARCHAR(MAX)")
    private String footerSettings;

    @Column(name = "is_ordering_open", nullable = false)
    private boolean orderingOpen;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected ShopSettings() {
    }

    public void updateContact(
            String phone, String zalo, String messengerUrl,
            String address, String openingHours, String ownerName, String taxCode) {
        this.phone = phone;
        this.zalo = zalo;
        this.messengerUrl = messengerUrl;
        this.address = address;
        this.openingHours = openingHours;
        this.ownerName = ownerName;
        this.taxCode = taxCode;
    }

    public void updateBank(String bankName, String accountNumber, String accountName, String transferQrUrl) {
        this.bankName = bankName;
        this.bankAccountNumber = accountNumber;
        this.bankAccountName = accountName;
        this.transferQrUrl = transferQrUrl;
    }

    public void setPromises(String promises) {
        this.promises = promises;
    }

    public void setOrderingOpen(boolean orderingOpen) {
        this.orderingOpen = orderingOpen;
    }

    public void setFooterSettings(String footerSettings) {
        this.footerSettings = footerSettings;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getPhone() { return phone; }
    public String getZalo() { return zalo; }
    public String getMessengerUrl() { return messengerUrl; }
    public String getAddress() { return address; }
    public String getOpeningHours() { return openingHours; }
    public String getOwnerName() { return ownerName; }
    public String getTaxCode() { return taxCode; }
    public String getBankName() { return bankName; }
    public String getBankAccountNumber() { return bankAccountNumber; }
    public String getBankAccountName() { return bankAccountName; }
    public String getTransferQrUrl() { return transferQrUrl; }
    public String getPromises() { return promises; }
    public String getFooterSettings() { return footerSettings; }
    public boolean isOrderingOpen() { return orderingOpen; }
}
