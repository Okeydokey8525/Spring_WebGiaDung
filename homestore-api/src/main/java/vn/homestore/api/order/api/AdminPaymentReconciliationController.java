package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.application.PaymentReconciliationService;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/orders/reconciliation")
public class AdminPaymentReconciliationController {
    private final PaymentReconciliationService reconciliation;

    public AdminPaymentReconciliationController(PaymentReconciliationService reconciliation) {
        this.reconciliation = reconciliation;
    }

    @GetMapping
    public PaymentReconciliationResponse list(@ModelAttribute PaymentReconciliationQuery query,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "25") int size) {
        return reconciliation.page(query, Math.max(0, page), Math.min(Math.max(size, 1), 100));
    }

    @PutMapping("/{id}")
    public PaymentReconciliationResponse.Row record(@PathVariable long id, @Valid @RequestBody RecordPayment body) {
        return reconciliation.record(id, body.revision(), body.received(), body.reference());
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@ModelAttribute PaymentReconciliationQuery query) throws IOException {
        byte[] workbook = PaymentReconciliationWorkbook.write(reconciliation.forExport(query));
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("doi-soat-" + LocalDate.now() + ".xlsx").build().toString())
                .body(workbook);
    }

    public record RecordPayment(@NotNull @PositiveOrZero Long revision,
                                @NotNull @PositiveOrZero @Digits(integer = 15, fraction = 0) BigDecimal received,
                                @Size(max = 150) String reference) {}
}
