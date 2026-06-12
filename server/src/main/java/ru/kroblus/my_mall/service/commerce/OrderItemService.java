package ru.kroblus.my_mall.service.commerce;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.entity.OrderItem;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.entity.DeliveryPackage;
import ru.kroblus.my_mall.dto.OrderItemDTO;
import ru.kroblus.my_mall.repository.DeliveryPackageRepository;
import ru.kroblus.my_mall.repository.OrderItemRepository;
import ru.kroblus.my_mall.repository.OrderRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.exception.NotFoundException;


@Service
public class OrderItemService {

    private final OrderItemRepository orderDetailRepository;
    private final OrderRepository ordersRepository;
    private final ProductRepository productsRepository;
    private final DeliveryPackageRepository deliveryPackageRepository;

    public OrderItemService(final OrderItemRepository orderDetailRepository,
            final OrderRepository ordersRepository, final ProductRepository productsRepository,
            final DeliveryPackageRepository deliveryPackageRepository) {
        this.orderDetailRepository = orderDetailRepository;
        this.ordersRepository = ordersRepository;
        this.productsRepository = productsRepository;
        this.deliveryPackageRepository = deliveryPackageRepository;
    }

    public List<OrderItemDTO> findAll() {
        final List<OrderItem> orderDetails = orderDetailRepository.findAll(Sort.by("orderDetailId"));
        return orderDetails.stream()
                .map(orderDetail -> mapToDTO(orderDetail, new OrderItemDTO()))
                .toList();
    }

    public OrderItemDTO get(final Integer orderDetailId) {
        return orderDetailRepository.findById(orderDetailId)
                .map(orderDetail -> mapToDTO(orderDetail, new OrderItemDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public Integer create(final OrderItemDTO orderDetailDTO) {
        final OrderItem orderDetail = new OrderItem();
        mapToEntity(orderDetailDTO, orderDetail);
        return orderDetailRepository.save(orderDetail).getOrderDetailId();
    }

    public void update(final Integer orderDetailId, final OrderItemDTO orderDetailDTO) {
        final OrderItem orderDetail = orderDetailRepository.findById(orderDetailId)
                .orElseThrow(NotFoundException::new);
        mapToEntity(orderDetailDTO, orderDetail);
        orderDetailRepository.save(orderDetail);
    }

    public void updateStatus(final Integer orderDetailId, final String status) {
        final OrderItem orderDetail = orderDetailRepository.findById(orderDetailId)
                .orElseThrow(NotFoundException::new);
        orderDetail.setFulfillmentStatus(normalizeStatus(status));
        orderDetailRepository.save(orderDetail);
    }

    public void delete(final Integer orderDetailId) {
        orderDetailRepository.deleteById(orderDetailId);
    }

    private OrderItemDTO mapToDTO(final OrderItem orderDetail,
            final OrderItemDTO orderDetailDTO) {
        orderDetailDTO.setOrderDetailId(orderDetail.getOrderDetailId());
        orderDetailDTO.setCartQuantity(orderDetail.getCartQuantity());
        orderDetailDTO.setPrice(orderDetail.getPrice());
        orderDetailDTO.setFulfillmentStatus(orderDetail.getFulfillmentStatus());
        orderDetailDTO.setOrder(orderDetail.getOrder() == null ? null : orderDetail.getOrder().getOrderId());
        orderDetailDTO.setProduct(orderDetail.getProduct() == null ? null : orderDetail.getProduct().getProductId());
        orderDetailDTO.setDeliveryPackage(orderDetail.getDeliveryPackage() == null
                ? null : orderDetail.getDeliveryPackage().getDeliveryPackageId());
        return orderDetailDTO;
    }

    private OrderItem mapToEntity(final OrderItemDTO orderDetailDTO,
            final OrderItem orderDetail) {
        orderDetail.setCartQuantity(orderDetailDTO.getCartQuantity());
        orderDetail.setPrice(orderDetailDTO.getPrice());
        orderDetail.setFulfillmentStatus(normalizeStatus(orderDetailDTO.getFulfillmentStatus()));
        final Order order = orderDetailDTO.getOrder() == null ? null : ordersRepository.findById(orderDetailDTO.getOrder())
                .orElseThrow(() -> new NotFoundException("order not found"));
        orderDetail.setOrder(order);
        final Product product = orderDetailDTO.getProduct() == null ? null : productsRepository.findById(orderDetailDTO.getProduct())
                .orElseThrow(() -> new NotFoundException("product not found"));
        orderDetail.setProduct(product);
        final DeliveryPackage deliveryPackage = orderDetailDTO.getDeliveryPackage() == null ? null
                : deliveryPackageRepository.findById(orderDetailDTO.getDeliveryPackage())
                        .orElseThrow(() -> new NotFoundException("delivery package not found"));
        orderDetail.setDeliveryPackage(deliveryPackage);
        return orderDetail;
    }

    private String normalizeStatus(final String status) {
        return status == null || status.isBlank() ? "Pending" : status;
    }

}
