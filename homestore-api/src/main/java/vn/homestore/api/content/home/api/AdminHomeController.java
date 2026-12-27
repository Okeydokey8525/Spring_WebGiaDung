package vn.homestore.api.content.home.api;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.content.home.application.HomeService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/home")
public class AdminHomeController {

    private final HomeService homeService;

    public AdminHomeController(HomeService homeService) {
        this.homeService = homeService;
    }

    @GetMapping
    public AdminHomeResponse get() {
        return homeService.edit(LocalDate.now());
    }

    @PutMapping
    public AdminHomeResponse save(@Valid @RequestBody SaveHomeRequest request) {
        return homeService.save(request, LocalDate.now());
    }
}
