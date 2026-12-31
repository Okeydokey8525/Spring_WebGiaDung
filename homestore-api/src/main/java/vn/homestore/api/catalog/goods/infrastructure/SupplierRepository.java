package vn.homestore.api.catalog.goods.infrastructure;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.goods.api.PurchaseStockRequests.SaveSupplier;
import vn.homestore.api.catalog.goods.api.PurchaseStockResponse.Supplier;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;

import java.util.List;

@Repository
public class SupplierRepository {
    private static final RowMapper<Supplier> MAPPER = (row, index) -> new Supplier(
            row.getLong("id"), row.getString("name"), row.getString("phone"), row.getString("email"),
            row.getString("address"), row.getString("notes"), row.getBoolean("active"));
    private final JdbcTemplate jdbc;

    public SupplierRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Supplier> search(String query, boolean activeOnly, int page) {
        return jdbc.query("""
                SELECT id, name, phone, email, address, notes, active FROM dbo.goods_suppliers
                WHERE (? = 0 OR active = 1)
                  AND (? = '' OR CHARINDEX(?, name COLLATE Latin1_General_100_CI_AI) > 0 OR CHARINDEX(?, phone) > 0)
                ORDER BY active DESC, name, id OFFSET ? ROWS FETCH NEXT 51 ROWS ONLY
                """, MAPPER, activeOnly ? 1 : 0, query, query, query, (long) page * 50);
    }

    @Transactional
    public Supplier save(Long id, SaveSupplier data) {
        String name = data.name().strip();
        String phone = clean(data.phone());
        String email = clean(data.email());
        String address = clean(data.address());
        String notes = clean(data.notes());
        try {
            if (id == null) {
                id = jdbc.queryForObject("""
                        INSERT INTO dbo.goods_suppliers(name, phone, email, address, notes, active)
                        OUTPUT INSERTED.id VALUES (?, ?, ?, ?, ?, ?)
                        """, Long.class, name, phone, email, address, notes, data.active());
            } else if (jdbc.update("""
                    UPDATE dbo.goods_suppliers SET name = ?, phone = ?, email = ?, address = ?, notes = ?, active = ?
                    WHERE id = ?
                    """, name, phone, email, address, notes, data.active(), id) == 0) {
                throw missing();
            }
        } catch (DuplicateKeyException e) {
            throw new ResourceConflictException("Tên nhà cung cấp đã có.");
        }
        return find(id, false);
    }

    public Supplier lockActive(long id) {
        Supplier supplier = find(id, true);
        if (!supplier.active()) throw new ResourceConflictException("Nhà cung cấp đã ngừng dùng. Chọn nhà cung cấp khác.");
        return supplier;
    }

    private Supplier find(long id, boolean lock) {
        return jdbc.query("SELECT id, name, phone, email, address, notes, active FROM dbo.goods_suppliers"
                        + (lock ? " WITH (UPDLOCK, HOLDLOCK)" : "") + " WHERE id = ?", MAPPER, id)
                .stream().findFirst().orElseThrow(SupplierRepository::missing);
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static ResourceNotFoundException missing() {
        return new ResourceNotFoundException("Không tìm thấy nhà cung cấp.");
    }
}
