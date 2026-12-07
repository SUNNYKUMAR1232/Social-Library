package com.openshelf.auth;

import com.openshelf.common.ApiException;
import com.openshelf.users.User;
import com.openshelf.users.UserDtos;
import com.openshelf.users.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        if (userRepository.existsByUsernameIgnoreCase(req.username())) {
            throw new ApiException(HttpStatus.CONFLICT, "Username is already taken");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setUsername(req.username().trim().toLowerCase());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user = userRepository.save(user);

        String token = jwtService.generateToken(user.getId(), user.getRole());
        return new AuthDtos.AuthResponse(token, UserDtos.UserProfileResponse.from(user));
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        String id = req.identifier().trim();
        User user = userRepository.findByEmailIgnoreCase(id)
                .or(() -> userRepository.findByUsernameIgnoreCase(id))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }

        String token = jwtService.generateToken(user.getId(), user.getRole());
        return new AuthDtos.AuthResponse(token, UserDtos.UserProfileResponse.from(user));
    }
}
