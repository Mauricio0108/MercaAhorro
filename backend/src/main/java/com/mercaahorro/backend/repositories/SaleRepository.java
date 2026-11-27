package com.mercaahorro.backend.repositories;

import com.mercaahorro.backend.entities.Sale;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SaleRepository extends JpaRepository<Sale, Long> {
    List<Sale> findByCustomerIdOrderBySaleDateDesc(Long customerId);
}