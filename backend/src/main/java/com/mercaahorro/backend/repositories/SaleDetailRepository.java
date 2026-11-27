package com.mercaahorro.backend.repositories;

import com.mercaahorro.backend.entities.SaleDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SaleDetailRepository extends JpaRepository<SaleDetail, Long> {
    List<SaleDetail> findBySaleId(Long saleId);
}