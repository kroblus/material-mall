const productData =
    [
        {
            id: 1,
            name: 'SparkleShine Toothpaste',
            price: 100,
            description: 'Very Good',
            sales: 10,
            src: '1.jpg',
            status: true,
            category: 'Health',
            createDate: new Date('2024-05-22'),
            stock: 500
        },
        {
            id: 2,
            name: 'CozyDreams Blanket',
            price: 89,
            description: 'This is a fantastic product!',
            sales: 15,
            src: '2.jpg',
            status: false,
            category: 'Home',
            createDate: new Date('2024-05-22'),
            stock: 750
        },
        {
            id: 3,
            name: 'FreshBreeze Air Freshener',
            price: 120,
            description: 'Grab it now while stocks last!',
            sales: 8,
            src: '3.jpg',
            status: true,
            category: 'Home',
            createDate: new Date('2024-05-22'),
            stock: 300
        },
        {
            id: 4,
            name: 'HappyPaws Pet Shampoo',
            price: 75,
            description: 'Limited time offer!',
            sales: 12,
            src: '4.jpg',
            status: false,
            category: 'Pet',
            createDate: new Date('2024-05-22'),
            stock: 650
        },
        {
            id: 5,
            name: 'Product 5',
            price: 95,
            description: 'Highly recommended!',
            sales: 18,
            src: '5.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 400
        },
        {
            id: 6,
            name: 'Product 6',
            price: 110,
            description: 'New arrival!',
            sales: 7,
            src: '6.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 850
        },
        {
            id: 7,
            name: 'Product 7',
            price: 82,
            description: 'Bestseller!',
            sales: 25,
            src: '7.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 700
        },
        {
            id: 8,
            name: 'Product 8',
            price: 105,
            description: 'Limited stock available!',
            sales: 14,
            src: '8.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 950
        },
        {
            id: 9,
            name: 'Product 9',
            price: 88,
            description: 'Great value for money!',
            sales: 22,
            src: '9.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 550
        },
        {
            id: 10,
            name: 'Product 10',
            price: 115,
            description: 'Popular choice!',
            sales: 9,
            src: '10.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 600
        },
        {
            id: 11,
            name: 'Product 11',
            price: 93,
            description: 'Customer favorite!',
            sales: 16,
            src: '11.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 720
        },
        {
            id: 12,
            name: 'Product 12',
            price: 102,
            description: 'Must-have item!',
            sales: 13,
            src: '12.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 400
        },
        {
            id: 13,
            name: 'Product 13',
            price: 78,
            description: 'Limited time offer!',
            sales: 19,
            src: '13.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 520
        },
        {
            id: 14,
            name: 'Product 14',
            price: 99,
            description: 'Deal of the day!',
            sales: 26,
            src: '14.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 680
        },
        {
            id: 15,
            name: 'Product 15',
            price: 91,
            description: 'Exclusive offer!',
            sales: 10,
            src: '15.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 490
        },
        {
            id: 16,
            name: 'Product 16',
            price: 107,
            description: 'Limited edition!',
            sales: 17,
            src: '16.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 870
        },
        {
            id: 17,
            name: 'Product 17',
            price: 85,
            description: 'Hot item!',
            sales: 23,
            src: '17.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 750
        },
        {
            id: 18,
            name: 'Product 18',
            price: 120,
            description: 'Best value!',
            sales: 8,
            src: '18.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 620
        },
        {
            id: 19,
            name: 'Product 19',
            price: 96,
            description: 'Grab it now!',
            sales: 15,
            src: '19.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 580
        },
        {
            id: 20,
            name: 'Product 20',
            price: 84,
            description: 'Customer pick!',
            sales: 21,
            src: '20.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 790
        },
        {
            id: 21,
            name: 'Product 21',
            price: 110,
            description: 'New arrival!',
            sales: 11,
            src: '21.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 680
        },
        {
            id: 22,
            name: 'Product 22',
            price: 97,
            description: 'Limited stock!',
            sales: 18,
            src: '22.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 530
        },
        {
            id: 23,
            name: 'Product 23',
            price: 89,
            description: 'Best deal!',
            sales: 24,
            src: '23.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 670
        },
        {
            id: 24,
            name: 'Product 24',
            price: 114,
            description: 'Top seller!',
            sales: 12,
            src: '24.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 860
        },
        {
            id: 25,
            name: 'Product 25',
            price: 103,
            description: 'Hot deal!',
            sales: 20,
            src: '25.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 780
        },
        {
            id: 26,
            name: 'Product 26',
            price: 86,
            description: 'Special offer!',
            sales: 14,
            src: '26.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 610
        },
        {
            id: 27,
            name: 'Product 27',
            price: 98,
            description: 'Exclusive deal!',
            sales: 22,
            src: '27.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 740
        },
        {
            id: 28,
            name: 'Product 28',
            price: 101,
            description: 'Unbeatable price!',
            sales: 9,
            src: '28.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 670
        },
        {
            id: 29,
            name: 'Product 29',
            price: 92,
            description: 'Limited availability!',
            sales: 16,
            src: '29.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 680
        },
        {
            id: 30,
            name: 'Product 30',
            price: 108,
            description: "Don't miss out!",
            sales: 13,
            src: '30.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 820
        },
        {
            id: 31,
            name: 'Product 31',
            price: 94,
            description: 'Value for money!',
            sales: 19,
            src: '31.jpg',
            status: true,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 570
        },
        {
            id: 32,
            name: 'Product 32',
            price: 111,
            description: 'Great choice!',
            sales: 25,
            src: '32.jpg',
            status: false,
            category: 'General',
            createDate: new Date('2024-05-22'),
            stock: 940
        },
        {
            id: 33,
            name: 'iPhone 14',
            price: 999,
            description: 'Latest model of iPhone!',
            sales: 10,
            src: '33.jpg',
            status: true,
            category: 'Smartphones',
            createDate: new Date('2024-05-22'),
            stock: 50
        }
    ]



const getProductData = () => {
    productData.forEach(product => {
        product.supplierId = Math.floor(Math.random() * 5) + 1;
    });
    return productData;
}


export default getProductData;
