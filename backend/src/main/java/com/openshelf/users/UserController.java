package com.openshelf.users;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserDtos.UserProfileResponse me(@AuthenticationPrincipal UUID userId) {
        return UserDtos.UserProfileResponse.from(userService.getById(userId));
    }

    @PatchMapping("/me/settings")
    public UserDtos.UserProfileResponse updateSettings(
            @AuthenticationPrincipal UUID userId,
            @Valid @RequestBody UserDtos.UpdateSettingsRequest request
    ) {
        return userService.updateSettings(userId, request);
    }
}
