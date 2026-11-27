package com.mercaahorro.backend.services;

import com.mercaahorro.backend.entities.User;
import com.mercaahorro.backend.repositories.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
public class UserService {

    private static final Set<String> ALLOWED_ROLES = Set.of("ADMIN", "EMPLOYEE", "CUSTOMER");

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<User> findAll(String role) {
        if (role != null && !role.isBlank()) {
            String normalizedRole = role.trim().toUpperCase();
            return userRepository.findAll().stream()
                    .filter(u -> normalizedRole.equalsIgnoreCase(u.getRole()))
                    .toList();
        }
        return userRepository.findAll();
    }

    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
    }

    @Transactional
    public User createUser(User user) {
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            throw new RuntimeException("Email is required");
        }
        if (user.getDocumentNumber() == null || user.getDocumentNumber().isBlank()) {
            throw new RuntimeException("Document number is required");
        }
        if (user.getRole() == null || user.getRole().isBlank()) {
            throw new RuntimeException("Role is required (ADMIN, EMPLOYEE, CUSTOMER)");
        }

        String normalizedRole = user.getRole().trim().toUpperCase();
        if (!ALLOWED_ROLES.contains(normalizedRole)) {
            throw new RuntimeException("Invalid role: " + user.getRole() + ". Allowed: ADMIN, EMPLOYEE, CUSTOMER");
        }

        if (userRepository.existsByEmail(user.getEmail().trim())) {
            throw new RuntimeException("Email already exists: " + user.getEmail());
        }
        if (userRepository.existsByDocumentNumber(user.getDocumentNumber().trim())) {
            throw new RuntimeException("Document number already exists: " + user.getDocumentNumber());
        }

        user.setFullName(user.getFullName() != null ? user.getFullName().trim() : null);
        user.setDocumentNumber(user.getDocumentNumber().trim());
        user.setEmail(user.getEmail().trim());
        user.setRole(normalizedRole);

        if (user.getActive() == null) {
            user.setActive(true);
        }
        if (user.getCreatedAt() == null) {
            user.setCreatedAt(LocalDateTime.now());
        }

        return userRepository.save(user);
    }
}
