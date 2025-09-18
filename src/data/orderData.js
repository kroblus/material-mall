const orders = [
    {
        orderId: 1,
        userId: 3,
        orderData: "2024-05-01",
        productId: 12,
        quantity: 2,
        totalAmount: 45.90,
        status: "pending"
    },
    {
        orderId: 2,
        userId: 7,
        orderData: "2024-05-02",
        productId: 22,
        quantity: 1,
        totalAmount: 25.00,
        status: "shipped"
    },
    {
        orderId: 3,
        userId: 5,
        orderData: "2024-05-03",
        productId: 5,
        quantity: 3,
        totalAmount: 75.00,
        status: "delivered"
    },
    {
        orderId: 4,
        userId: 1,
        orderData: "2024-05-04",
        productId: 18,
        quantity: 2,
        totalAmount: 49.98,
        status: "cancelled"
    },
    {
        orderId: 5,
        userId: 10,
        orderData: "2024-05-05",
        productId: 30,
        quantity: 1,
        totalAmount: 20.00,
        status: "pending"
    },
    {
        orderId: 6,
        userId: 4,
        orderData: "2024-05-06",
        productId: 15,
        quantity: 4,
        totalAmount: 100.00,
        status: "shipped"
    },
    {
        orderId: 7,
        userId: 2,
        orderData: "2024-05-07",
        productId: 27,
        quantity: 2,
        totalAmount: 60.00,
        status: "delivered"
    },
    {
        orderId: 8,
        userId: 8,
        orderData: "2024-05-08",
        productId: 11,
        quantity: 3,
        totalAmount: 45.00,
        status: "cancelled"
    },
    {
        orderId: 9,
        userId: 6,
        orderData: "2024-05-09",
        productId: 9,
        quantity: 1,
        totalAmount: 15.00,
        status: "pending"
    },
    {
        orderId: 10,
        userId: 9,
        orderData: "2024-05-10",
        productId: 20,
        quantity: 2,
        totalAmount: 40.00,
        status: "shipped"
    },
    {
        orderId: 11,
        userId: 1,
        orderData: "2024-05-11",
        productId: 2,
        quantity: 1,
        totalAmount: 10.00,
        status: "delivered"
    },
    {
        orderId: 12,
        userId: 3,
        orderData: "2024-05-12",
        productId: 25,
        quantity: 3,
        totalAmount: 75.00,
        status: "cancelled"
    },
    {
        orderId: 13,
        userId: 5,
        orderData: "2024-05-13",
        productId: 4,
        quantity: 2,
        totalAmount: 30.00,
        status: "pending"
    },
    {
        orderId: 14,
        userId: 7,
        orderData: "2024-05-14",
        productId: 13,
        quantity: 4,
        totalAmount: 100.00,
        status: "shipped"
    },
    {
        orderId: 15,
        userId: 8,
        orderData: "2024-05-15",
        productId: 33,
        quantity: 1,
        totalAmount: 35.00,
        status: "delivered"
    },
    {
        orderId: 16,
        userId: 9,
        orderData: "2024-05-16",
        productId: 21,
        quantity: 2,
        totalAmount: 50.00,
        status: "cancelled"
    },
    {
        orderId: 17,
        userId: 10,
        orderData: "2024-05-17",
        productId: 7,
        quantity: 3,
        totalAmount: 60.00,
        status: "pending"
    },
    {
        orderId: 18,
        userId: 2,
        orderData: "2024-05-18",
        productId: 28,
        quantity: 2,
        totalAmount: 70.00,
        status: "shipped"
    },
    {
        orderId: 19,
        userId: 4,
        orderData: "2024-05-19",
        productId: 6,
        quantity: 1,
        totalAmount: 15.00,
        status: "delivered"
    },
    {
        orderId: 20,
        userId: 6,
        orderData: "2024-05-20",
        productId: 16,
        quantity: 4,
        totalAmount: 100.00,
        status: "cancelled"
    }
];

export const getOrderData = () => {
    return orders;
};
