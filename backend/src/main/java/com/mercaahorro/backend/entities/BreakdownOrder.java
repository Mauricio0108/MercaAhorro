package com.mercaahorro.backend.entities;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "breakdownOrders")
public class BreakdownOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "ruleId", nullable = false)
    private BreakdownRule rule;

    @ManyToOne
    @JoinColumn(name = "employeeId", nullable = false)
    private User employee;

    @Column(nullable = false)
    private Integer sourceQuantity;

    @Column(nullable = false)
    private Integer generatedQuantity;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(length = 200)
    private String notes;

    public BreakdownOrder() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public BreakdownRule getRule() { return rule; }
    public void setRule(BreakdownRule rule) { this.rule = rule; }

    public User getEmployee() { return employee; }
    public void setEmployee(User employee) { this.employee = employee; }

    public Integer getSourceQuantity() { return sourceQuantity; }
    public void setSourceQuantity(Integer sourceQuantity) { this.sourceQuantity = sourceQuantity; }

    public Integer getGeneratedQuantity() { return generatedQuantity; }
    public void setGeneratedQuantity(Integer generatedQuantity) { this.generatedQuantity = generatedQuantity; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
