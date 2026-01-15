package com.example.demo.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
public class ProductServiceTest {

    @Test
    @DisplayName("Should create a new product")
    @Tag("product")
    public void testCreateProduct() {
        // Arrange
        String name = "Test Product";
        Double price = 99.99;

        // Act
        Product product = productService.createProduct(name, price);

        // Assert
        assertNotNull(product);
        assertEquals(name, product.getName());
        assertEquals(price, product.getPrice());
    }

    @Test
    @DisplayName("Should update product price")
    @Tag("product")
    public void testUpdateProductPrice() {
        // Arrange
        Long productId = 1L;
        Double newPrice = 149.99;

        // Act
        productService.updatePrice(productId, newPrice);

        // Assert
        Product product = productService.findById(productId);
        assertEquals(newPrice, product.getPrice());
    }
}
