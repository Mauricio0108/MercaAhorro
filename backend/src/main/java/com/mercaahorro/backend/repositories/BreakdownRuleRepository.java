package com.mercaahorro.backend.repositories;

import com.mercaahorro.backend.entities.BreakdownRule;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BreakdownRuleRepository extends JpaRepository<BreakdownRule, Long> {
    List<BreakdownRule> findBySourceProductIdAndActiveTrue(Long sourceProductId);
}
