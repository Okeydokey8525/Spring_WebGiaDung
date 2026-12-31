package vn.homestore.api.identity.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.DynamicUpdate;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Set;

@Entity
@DynamicUpdate
@Table(name = "user_accounts")
public class UserAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, length = 320, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword;

    @Column(name = "credentials_version", nullable = false)
    private int credentialsVersion;

    @Column(name = "mfa_secret", length = 64)
    private byte[] mfaSecret;

    @Column(name = "mfa_last_step")
    private Long mfaLastStep;

    @ElementCollection
    @CollectionTable(name = "staff_parts", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "part", nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private Set<StaffPart> parts = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected UserAccount() {
        // JPA requires a default constructor.
    }

    public UserAccount(String fullName, String email, String passwordHash, UserRole role) {
        this.fullName = fullName;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        this.updatedAt = this.createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public UserRole getRole() {
        return role;
    }

    public boolean isActive() {
        return active;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public int getCredentialsVersion() {
        return credentialsVersion;
    }

    public boolean hasMfa() {
        return mfaSecret != null;
    }

    public byte[] getMfaSecret() {
        return mfaSecret;
    }

    public Long getMfaLastStep() {
        return mfaLastStep;
    }

    public void setMfa(byte[] secret, long step) {
        mfaSecret = secret;
        mfaLastStep = step;
        revokeSessions();
    }

    public void useMfaStep(long step) {
        mfaLastStep = step;
    }

    public void revokeSessions() {
        credentialsVersion++;
    }

    /** What a STAFF account may open. Empty for customers and owners. */
    public Set<StaffPart> getParts() {
        return Set.copyOf(parts);
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    /** Ends every session signed in with the old password. */
    public void changePassword(String passwordHash, boolean mustChangePassword) {
        this.passwordHash = passwordHash;
        this.mustChangePassword = mustChangePassword;
        revokeSessions();
    }

    public void makeOwner() {
        this.role = UserRole.ADMIN;
        this.parts.clear();
    }

    public void makeStaff(Set<StaffPart> parts) {
        this.role = UserRole.STAFF;
        this.parts.retainAll(parts);
        this.parts.addAll(parts);
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
