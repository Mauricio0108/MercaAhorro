package com.mercaahorro.backend.controllers;

import com.mercaahorro.backend.entities.InventoryMovement;
import com.mercaahorro.backend.repositories.InventoryMovementRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/movements")
@CrossOrigin(origins = "*")
public class InventoryMovementController {

    private final InventoryMovementRepository movementRepository;

    public InventoryMovementController(InventoryMovementRepository movementRepository) {
        this.movementRepository = movementRepository;
    }

    @GetMapping
    public List<InventoryMovement> getMovements(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) String movementType
    ) {
        List<InventoryMovement> movements = (productId != null)
                ? movementRepository.findByProductIdOrderByCreatedAtDesc(productId)
                : movementRepository.findAll();

        if (movementType != null && !movementType.isBlank()) {
            String normalizedType = movementType.trim().toUpperCase();
            return movements.stream()
                    .filter(m -> normalizedType.equalsIgnoreCase(m.getMovementType()))
                    .toList();
        }

        return movements;
    }
}