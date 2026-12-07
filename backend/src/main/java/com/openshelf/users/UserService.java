package com.openshelf.users;

import com.openshelf.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

@Service
public class UserService {
    private static final Set<Integer> ALLOWED_RETENTION_DAYS = Set.of(7, 30, 60, 90);
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User getById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }

    @Transactional
    public UserDtos.UserProfileResponse updateSettings(UUID userId, UserDtos.UpdateSettingsRequest req) {
        User user = getById(userId);
        if (req.trashRetentionDays() != null && !ALLOWED_RETENTION_DAYS.contains(req.trashRetentionDays())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "trashRetentionDays must be 7, 30, 60, 90, or null for manual");
        }
        user.setTrashRetentionDays(req.trashRetentionDays());

        if (req.readerTheme() != null) {
            user.setReaderTheme(req.readerTheme());
        }
        if (req.readerFontSize() != null) {
            user.setReaderFontSize(req.readerFontSize());
        }
        if (req.readerFontFamily() != null) {
            user.setReaderFontFamily(req.readerFontFamily());
        }
        if (req.readerLineSpacing() != null) {
            if (req.readerLineSpacing().compareTo(new BigDecimal("1.00")) < 0
                    || req.readerLineSpacing().compareTo(new BigDecimal("2.50")) > 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "readerLineSpacing must be between 1.00 and 2.50");
            }
            user.setReaderLineSpacing(req.readerLineSpacing());
        }
        return UserDtos.UserProfileResponse.from(userRepository.save(user));
    }
}
