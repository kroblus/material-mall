package ru.kroblus.my_mall.service.delivery;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class DeliveryLocationCleanupJob {

    private final DeliveryTrackingService deliveryTrackingService;

    public DeliveryLocationCleanupJob(final DeliveryTrackingService deliveryTrackingService) {
        this.deliveryTrackingService = deliveryTrackingService;
    }

    @Scheduled(cron = "${app.delivery.location-cleanup-cron}")
    public void cleanupExpiredCoordinates() {
        deliveryTrackingService.purgeExpiredLocations();
    }
}
