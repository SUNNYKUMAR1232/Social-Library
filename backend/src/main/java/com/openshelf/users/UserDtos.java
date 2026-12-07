package com.openshelf.users;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.util.UUID;

public class UserDtos {
    public record UserProfileResponse(
            UUID id,
            String name,
            String username,
            String email,
            String role,
            Integer trashRetentionDays,
            String readerTheme,
            Integer readerFontSize,
            String readerFontFamily,
            BigDecimal readerLineSpacing
    ) {
        public static UserProfileResponse from(User user) {
            return new UserProfileResponse(
                    user.getId(),
                    user.getName(),
                    user.getUsername(),
                    user.getEmail(),
                    user.getRole(),
                    user.getTrashRetentionDays(),
                    user.getReaderTheme(),
                    user.getReaderFontSize(),
                    user.getReaderFontFamily(),
                    user.getReaderLineSpacing()
            );
        }
    }

    public record UpdateSettingsRequest(
            Integer trashRetentionDays,
            @Pattern(regexp = "light|dark|sepia", message = "Theme must be light, dark, or sepia")
            String readerTheme,
            @Min(12) @Max(32)
            Integer readerFontSize,
            @Pattern(regexp = "serif|sans|mono", message = "Font family must be serif, sans, or mono")
            String readerFontFamily,
            BigDecimal readerLineSpacing
    ) {}
}
