package vn.homestore.api.shop.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.shop.api.ShopPolicyController.Action;
import vn.homestore.api.shop.api.ShopPolicyController.Draft;
import vn.homestore.api.shop.api.ShopPolicyController.Edit;
import vn.homestore.api.shop.api.ShopPolicyController.Kind;
import vn.homestore.api.shop.api.ShopPolicyController.Published;
import vn.homestore.api.shop.infrastructure.ShopPolicyRepository;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class ShopPolicyService {
    private final ShopPolicyRepository repository;

    public ShopPolicyService(ShopPolicyRepository repository) {
        this.repository = repository;
    }

    public List<Draft> drafts() {
        return repository.drafts();
    }

    public List<Published> published() {
        return repository.published();
    }

    @Transactional
    public Draft edit(Kind kind, Edit request) {
        String body = request.body() == null ? "" : request.body().strip();
        if (request.action() == Action.PUBLISH && body.isBlank()) {
            throw new InvalidRequestException("Nhập nội dung chính sách trước khi công bố.");
        }
        return repository.edit(kind, request.action(), body);
    }
}
