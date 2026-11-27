package com.mercaahorro.backend.entities;

import jakarta.persistence.*;

@Entity
@Table(name = "breakdownRules")
public class BreakdownRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "sourceProductId", nullable = false)
    private Product sourceProduct;

    @ManyToOne
    @JoinColumn(name = "targetProductId", nullable = false)
    private Product targetProduct;

    @Column(nullable = false)
    private Integer equivalentQuantity;

    @Column(nullable = false)
    private Boolean active = true;

    public BreakdownRule() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Product getSourceProduct() { return sourceProduct; }
    public void setSourceProduct(Product sourceProduct) { this.sourceProduct = sourceProduct; }

    public Product getTargetProduct() { return targetProduct; }
    public void setTargetProduct(Product targetProduct) { this.targetProduct = targetProduct; }

    public Integer getEquivalentQuantity() { return equivalentQuantity; }
    public void setEquivalentQuantity(Integer equivalentQuantity) { this.equivalentQuantity = equivalentQuantity; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}
