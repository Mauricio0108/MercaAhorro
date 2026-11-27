package com.mercaahorro.backend.controllers;

import com.mercaahorro.backend.entities.Sale;
import com.mercaahorro.backend.entities.SaleDetail;
import com.mercaahorro.backend.services.SaleService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sales")
@CrossOrigin(origins = "*")
public class SaleController {

    private final SaleService saleService;

    public SaleController(SaleService saleService) {
        this.saleService = saleService;
    }

    @GetMapping
    public List<Sale> getAllSales() {
        return saleService.findAllSales();
    }

    @GetMapping("/{id}/details")
    public List<SaleDetail> getSaleDetails(@PathVariable Long id) {
        return saleService.findDetailsBySaleId(id);
    }

    @PostMapping
    public ResponseEntity<Sale> createSale(@RequestBody SaleService.CreateSaleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(saleService.createSale(request));
    }
}
