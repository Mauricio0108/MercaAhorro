package com.mercaahorro.backend.controllers;

import com.mercaahorro.backend.entities.BreakdownOrder;
import com.mercaahorro.backend.entities.BreakdownRule;
import com.mercaahorro.backend.services.BreakdownService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/breakdowns")
@CrossOrigin(origins = "*")
public class BreakdownController {

    private final BreakdownService breakdownService;

    public BreakdownController(BreakdownService breakdownService) {
        this.breakdownService = breakdownService;
    }

    @GetMapping("/rules")
    public List<BreakdownRule> getRules() {
        return breakdownService.findAllRules();
    }

    @GetMapping("/orders")
    public List<BreakdownOrder> getOrders() {
        return breakdownService.findAllOrders();
    }

    public record ExecuteBreakdownRequest(Long ruleId, Long employeeId, Integer sourceQuantity, String notes) {}

    @PostMapping("/orders")
    public ResponseEntity<BreakdownOrder> createOrder(@RequestBody ExecuteBreakdownRequest request) {
        BreakdownOrder created = breakdownService.executeBreakdown(
                request.ruleId(),
                request.employeeId(),
                request.sourceQuantity(),
                request.notes()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
