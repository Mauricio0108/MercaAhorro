package com.mercaahorro.backend.services;

import com.mercaahorro.backend.entities.InventoryMovement;
import com.mercaahorro.backend.entities.Product;
import com.mercaahorro.backend.entities.User;
import com.mercaahorro.backend.repositories.InventoryMovementRepository;
import com.mercaahorro.backend.repositories.ProductRepository;
import com.mercaahorro.backend.repositories.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final InventoryMovementRepository movementRepository;
    private final UserRepository userRepository;

    public ProductService(
            ProductRepository productRepository,
            InventoryMovementRepository movementRepository,
            UserRepository userRepository
    ) {
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
        this.userRepository = userRepository;
    }

    public List<Product> findAll() {
        return productRepository.findAll();
    }

    public Product findById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found with id: " + id));
    }

    public Product save(Product product) {
        return productRepository.save(product);
    }

    @Transactional
    public Product adjustStock(Long productId, Long employeeId, String movementType, Integer quantity, String notes) {
        if (quantity == null || quantity <= 0) {
            throw new RuntimeException("Quantity must be greater than zero");
        }

        Product product = findById(productId);
        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + employeeId));

        if ("ENTRY".equalsIgnoreCase(movementType) || "ADJUSTMENT".equalsIgnoreCase(movementType)) {
            product.setStock(product.getStock() + quantity);
        } else if ("EXIT".equalsIgnoreCase(movementType)) {
            if (product.getStock() < quantity) {
                throw new RuntimeException("Insufficient stock for product: " + product.getName());
            }
            product.setStock(product.getStock() - quantity);
        } else {
            throw new RuntimeException("Unsupported movementType: " + movementType);
        }

        Product updated = productRepository.save(product);

        InventoryMovement movement = new InventoryMovement();
        movement.setProduct(updated);
        movement.setEmployee(employee);
        movement.setMovementType(movementType.toUpperCase());
        movement.setQuantity(quantity);
        movement.setNotes(notes);
        movementRepository.save(movement);

        return updated;
    }
}
