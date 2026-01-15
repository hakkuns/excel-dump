package com.example.demo.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
public class UserServiceTest {

    @Test
    @DisplayName("Should create a new user")
    @Tag("user")
    @Tag("creation")
    public void testCreateUser() {
        // Arrange
        String username = "testuser";
        String email = "test@example.com";

        // Act
        User user = userService.createUser(username, email);

        // Assert
        assertNotNull(user);
        assertEquals(username, user.getUsername());
        assertEquals(email, user.getEmail());
    }

    @Test
    @DisplayName("Should find user by ID")
    @Tag("user")
    @Tag("retrieval")
    public void testFindUserById() {
        // Arrange
        Long userId = 1L;

        // Act
        Optional<User> result = userService.findById(userId);

        // Assert
        assertTrue(result.isPresent());
        assertEquals(userId, result.get().getId());
    }

    @Test
    @DisplayName("Should delete user")
    @Tag("user")
    @Tag("deletion")
    public void testDeleteUser() {
        // Arrange
        Long userId = 1L;

        // Act
        userService.deleteUser(userId);

        // Assert
        Optional<User> result = userService.findById(userId);
        assertFalse(result.isPresent());
    }
}
