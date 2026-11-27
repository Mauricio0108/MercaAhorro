package com.mercaahorro.backend.services;

import com.mercaahorro.backend.entities.InventoryMovement;
import com.mercaahorro.backend.entities.Product;
import com.mercaahorro.backend.entities.Sale;
import com.mercaahorro.backend.entities.SaleDetail;
import com.mercaahorro.backend.entities.User;
import com.mercaahorro.backend.repositories.InventoryMovementRepository;
import com.mercaahorro.backend.repositories.ProductRepository;
import com.mercaahorro.backend.repositories.SaleDetailRepository;
import com.mercaahorro.backend.repositories.SaleRepository;
import com.mercaahorro.backend.repositories.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class SaleService {

    private static final BigDecimal TAX_RATE = new BigDecimal("0.19");

    private final SaleRepository saleRepository;
    private final SaleDetailRepository saleDetailRepository;
    private final ProductRepository productRepository;
    private final InventoryMovementRepository movementRepository;
    private final UserRepository userRepository;

    public SaleService(
            SaleRepository saleRepository,
            SaleDetailRepository saleDetailRepository,
            ProductRepository productRepository,
            InventoryMovementRepository movementRepository,
            UserRepository userRepository
    ) {
        this.saleRepository = saleRepository;
        this.saleDetailRepository = saleDetailRepository;
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
        this.userRepository = userRepository;
    }

    public List<Sale> findAllSales() {
        return saleRepository.findAll();
    }

    public List<SaleDetail> findDetailsBySaleId(Long saleId) {
        return saleDetailRepository.findBySaleId(saleId);
    }

    public record SaleItemRequest(Long productId, Integer quantity) {}

    public record CreateSaleRequest(Long customerId, Long employeeId, List<SaleItemRequest> items) {}

    @Transactional
    public Sale createSale(CreateSaleRequest request) {
        if (request.items() == null || request.items().isEmpty()) {
            throw new RuntimeException("Sale must include at least one item");
        }

        User customer = userRepository.findById(request.customerId())
                .orElseThrow(() -> new RuntimeException("Customer not found with id: " + request.customerId()));
        User employee = userRepository.findById(request.employeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + request.employeeId()));

        Sale sale = new Sale();
        sale.setCustomer(customer);
        sale.setEmployee(employee);
        sale.setSubtotal(BigDecimal.ZERO);
        sale.setTax(BigDecimal.ZERO);
        sale.setTotal(BigDecimal.ZERO);
        sale.setStatus("COMPLETED");
        Sale savedSale = saleRepository.save(sale);

        BigDecimal subtotal = BigDecimal.ZERO;

        for (SaleItemRequest item : request.items()) {
            if (item.quantity() == null || item.quantity() <= 0) {
                throw new RuntimeException("Item quantity must be greater than zero");
            }

            Product product = productRepository.findById(item.productId())
                    .orElseThrow(() -> new RuntimeException("Product not found with id: " + item.productId()));

            if (product.getStock() < item.quantity()) {
                throw new RuntimeException("Insufficient stock for product: " + product.getName());
            }

            product.setStock(product.getStock() - item.quantity());
            productRepository.save(product);

            BigDecimal unitPrice = product.getSalePrice();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.quantity()));
            subtotal = subtotal.add(lineTotal);

            SaleDetail detail = new SaleDetail();
            detail.setSale(savedSale);
            detail.setProduct(product);
            detail.setQuantity(item.quantity());
            detail.setUnitPrice(unitPrice);
            detail.setLineTotal(lineTotal);
            saleDetailRepository.save(detail);

            InventoryMovement movement = new InventoryMovement();
            movement.setProduct(product);
            movement.setEmployee(employee);
            movement.setMovementType("EXIT");
            movement.setQuantity(item.quantity());
            movement.setNotes("Sale #" + savedSale.getId());
            movementRepository.save(movement);
        }

        BigDecimal tax = subtotal.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(tax).setScale(2, RoundingMode.HALF_UP);

        savedSale.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        savedSale.setTax(tax);
        savedSale.setTotal(total);

        return saleRepository.save(savedSale);
    }
}
