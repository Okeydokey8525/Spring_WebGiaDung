package vn.homestore.api.shop.api;

import jakarta.validation.constraints.NotNull;

public record SwitchOrderingRequest(@NotNull(message = "Chọn bật hoặc tắt.") Boolean isOpen) {
}
