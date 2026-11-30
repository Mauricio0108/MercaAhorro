package com.mercaahorro.backend.controllers;

import com.mercaahorro.backend.entities.Product;
import com.mercaahorro.backend.services.ProductService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "*")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<Product> getAllProducts() {
        return productService.findAll();
    }

    @GetMapping("/{id}")
    public Product getProductById(@PathVariable Long id) {
        return productService.findById(id);
    }

    @PostMapping
    public ResponseEntity<Product> createProduct(@RequestBody Product product) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.save(product));
    }

    public record StockAdjustmentRequest(Long employeeId, String movementType, Integer quantity, String notes) {}

    @PostMapping("/{id}/stock")
    public Product adjustStock(@PathVariable Long id, @RequestBody StockAdjustmentRequest request) {
        return productService.adjustStock(
                id,
                request.employeeId(),
                request.movementType(),
                request.quantity(),
                request.notes()
        );
    }
    @PutMapping("/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id, @RequestBody Product updatedProduct) {
        return ResponseEntity.ok(productService.updateProduct(id, updatedProduct));
    }
}
