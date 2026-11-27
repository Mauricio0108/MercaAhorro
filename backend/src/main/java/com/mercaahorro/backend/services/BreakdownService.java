package com.mercaahorro.backend.services;

import com.mercaahorro.backend.entities.BreakdownOrder;
import com.mercaahorro.backend.entities.BreakdownRule;
import com.mercaahorro.backend.entities.InventoryMovement;
import com.mercaahorro.backend.entities.Product;
import com.mercaahorro.backend.entities.User;
import com.mercaahorro.backend.repositories.BreakdownOrderRepository;
import com.mercaahorro.backend.repositories.BreakdownRuleRepository;
import com.mercaahorro.backend.repositories.InventoryMovementRepository;
import com.mercaahorro.backend.repositories.ProductRepository;
import com.mercaahorro.backend.repositories.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BreakdownService {

    private final BreakdownRuleRepository ruleRepository;
    private final BreakdownOrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final InventoryMovementRepository movementRepository;
    private final UserRepository userRepository;

    public BreakdownService(
            BreakdownRuleRepository ruleRepository,
            BreakdownOrderRepository orderRepository,
            ProductRepository productRepository,
            InventoryMovementRepository movementRepository,
            UserRepository userRepository
    ) {
        this.ruleRepository = ruleRepository;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
        this.userRepository = userRepository;
    }

    public List<BreakdownRule> findAllRules() {
        return ruleRepository.findAll();
    }

    public List<BreakdownOrder> findAllOrders() {
        return orderRepository.findAll();
    }

    @Transactional
    public BreakdownOrder executeBreakdown(Long ruleId, Long employeeId, Integer sourceQuantity, String notes) {
        if (sourceQuantity == null || sourceQuantity <= 0) {
            throw new RuntimeException("sourceQuantity must be greater than zero");
        }

        BreakdownRule rule = ruleRepository.findById(ruleId)
                .orElseThrow(() -> new RuntimeException("BreakdownRule not found with id: " + ruleId));

        if (!Boolean.TRUE.equals(rule.getActive())) {
            throw new RuntimeException("BreakdownRule is inactive");
        }

        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + employeeId));

        Product sourceProduct = rule.getSourceProduct();
        Product targetProduct = rule.getTargetProduct();

        if (sourceProduct.getStock() < sourceQuantity) {
            throw new RuntimeException("Insufficient stock in source product: " + sourceProduct.getName());
        }

        int generatedQuantity = sourceQuantity * rule.getEquivalentQuantity();

        sourceProduct.setStock(sourceProduct.getStock() - sourceQuantity);
        targetProduct.setStock(targetProduct.getStock() + generatedQuantity);

        productRepository.save(sourceProduct);
        productRepository.save(targetProduct);

        BreakdownOrder order = new BreakdownOrder();
        order.setRule(rule);
        order.setEmployee(employee);
        order.setSourceQuantity(sourceQuantity);
        order.setGeneratedQuantity(generatedQuantity);
        order.setNotes(notes);
        BreakdownOrder savedOrder = orderRepository.save(order);

        InventoryMovement outMovement = new InventoryMovement();
        outMovement.setProduct(sourceProduct);
        outMovement.setEmployee(employee);
        outMovement.setMovementType("BREAKDOWN_OUT");
        outMovement.setQuantity(sourceQuantity);
        outMovement.setNotes("Breakdown order #" + savedOrder.getId());
        movementRepository.save(outMovement);

        InventoryMovement inMovement = new InventoryMovement();
        inMovement.setProduct(targetProduct);
        inMovement.setEmployee(employee);
        inMovement.setMovementType("BREAKDOWN_IN");
        inMovement.setQuantity(generatedQuantity);
        inMovement.setNotes("Breakdown order #" + savedOrder.getId());
        movementRepository.save(inMovement);

        return savedOrder;
    }
}
