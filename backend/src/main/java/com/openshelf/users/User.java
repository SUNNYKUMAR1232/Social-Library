package com.openshelf.users;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, unique = true, length = 60)
    private String username;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(nullable = false, length = 30)
    private String role = "READER";

    @Column(name = "trash_retention_days")
    private Integer trashRetentionDays = 30;

    @Column(name = "reader_theme", nullable = false, length = 20)
    private String readerTheme = "light";

    @Column(name = "reader_font_size", nullable = false)
    private Integer readerFontSize = 18;

    @Column(name = "reader_font_family", nullable = false, length = 40)
    private String readerFontFamily = "serif";

    @Column(name = "reader_line_spacing", nullable = false, precision = 3, scale = 2)
    private BigDecimal readerLineSpacing = new BigDecimal("1.60");

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public Integer getTrashRetentionDays() { return trashRetentionDays; }
    public void setTrashRetentionDays(Integer trashRetentionDays) { this.trashRetentionDays = trashRetentionDays; }
    public String getReaderTheme() { return readerTheme; }
    public void setReaderTheme(String readerTheme) { this.readerTheme = readerTheme; }
    public Integer getReaderFontSize() { return readerFontSize; }
    public void setReaderFontSize(Integer readerFontSize) { this.readerFontSize = readerFontSize; }
    public String getReaderFontFamily() { return readerFontFamily; }
    public void setReaderFontFamily(String readerFontFamily) { this.readerFontFamily = readerFontFamily; }
    public BigDecimal getReaderLineSpacing() { return readerLineSpacing; }
    public void setReaderLineSpacing(BigDecimal readerLineSpacing) { this.readerLineSpacing = readerLineSpacing; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
