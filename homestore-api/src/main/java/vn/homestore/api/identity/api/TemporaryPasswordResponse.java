package vn.homestore.api.identity.api;

/** The only time the password can be read; the database keeps just its hash. */
public record TemporaryPasswordResponse(StaffResponse account, String temporaryPassword) {
}
