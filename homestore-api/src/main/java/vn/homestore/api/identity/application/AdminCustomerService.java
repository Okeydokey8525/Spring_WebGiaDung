package vn.homestore.api.identity.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.identity.api.AdminCustomerResponse;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.CustomerAccountRepository;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

@Service
public class AdminCustomerService {

    private final UserAccountRepository userAccountRepository;
    private final CustomerAccountRepository customerAccountRepository;

    public AdminCustomerService(
            UserAccountRepository userAccountRepository,
            CustomerAccountRepository customerAccountRepository
    ) {
        this.userAccountRepository = userAccountRepository;
        this.customerAccountRepository = customerAccountRepository;
    }

    @Transactional(readOnly = true)
    public AdminCustomerResponse find(String query, int page, int size) {
        return customerAccountRepository.find(query, page, size);
    }

    /** Only customer accounts: staff who look after customers must not be able to lock the owner out. */
    @Transactional
    public void updateCustomerStatus(Long id, boolean active) {
        UserAccount account = userAccountRepository.findById(id)
                .filter(found -> found.getRole() == UserRole.CUSTOMER)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản khách này."));

        account.setActive(active);
        userAccountRepository.saveAndFlush(account);
    }
}
