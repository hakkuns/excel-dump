package com.example.demo.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.AfterEach;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Autowired;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@DisplayName("User Service Tests")
public class UserServiceTest {

    @Autowired
    private UserService userService;

    @BeforeEach
    public void setUp() {
        // Setup code here
        userService.initialize();
    }

    @Test
    @DisplayName("Should create a new user successfully")
    @Tag("user")
    @Tag("creation")
    public void testCreateUser() {
        // Given
        String username = "testuser";
        String email = "test@example.com";

        // When
        User user = userService.createUser(username, email);

        // Then
        assertNotNull(user);
        assertEquals(username, user.getUsername());
        assertEquals(email, user.getEmail());
    }

    @Test
    @DisplayName("Should find user by ID")
    @Tag("user")
    public void testFindUserById() {
        // Given
        Long userId = 1L;

        // When
        User user = userService.findById(userId);

        // Then
        assertNotNull(user);
        assertEquals(userId, user.getId());
    }

    @Test
    @DisplayName("Should update user information")
    @Tag("user")
    @Tag("update")
    public void testUpdateUser() {
        // Given
        Long userId = 1L;
        String newEmail = "newemail@example.com";

        // When
        User updatedUser = userService.updateEmail(userId, newEmail);

        // Then
        assertNotNull(updatedUser);
        assertEquals(newEmail, updatedUser.getEmail());
    }

    @Test
    @DisplayName("Should delete user successfully")
    @Tag("user")
    @Tag("deletion")
    public void testDeleteUser() {
        // Given
        Long userId = 1L;

        // When
        boolean result = userService.deleteUser(userId);

        // Then
        assertTrue(result);
        assertNull(userService.findById(userId));
    }

    @Test
    @DisplayName("Should throw exception when user not found")
    @Tag("user")
    @Tag("exception")
    public void testUserNotFound() {
        // Given
        Long nonExistentUserId = 999L;

        // Then
        assertThrows(UserNotFoundException.class, () -> {
            userService.findById(nonExistentUserId);
        });
    }

    @AfterEach
    public void tearDown() {
        // Cleanup code here
        userService.cleanup();
    }
}
