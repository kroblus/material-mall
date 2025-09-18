const suppliers = [
    {
        id: 1,
        name: 'supplier1',
        description: 'Магазин, предлагающий качественные товары',
        email: 'merchant1@example.com',
        phone: '123-456-7890'
    },
    {
        id: 2,
        name: 'supplier2',
        description: 'Магазин, в котором особое внимание уделяется обслуживанию клиентов.',
        email: 'merchant2@example.com',
        phone: '234-567-8901'
    },
    {
        id: 3,
        name: 'supplier3',
        description: 'Магазин, в основе которого лежат инновации.',
        email: 'merchant3@example.com',
        phone: '345-678-9012'
    },
    {
        id: 4,
        name: 'supplier4',
        description: 'Магазин с экологическим подходом.',
        email: 'merchant4@example.com',
        phone: '456-789-0123'
    },
    {
        id: 5,
        name: 'supplier5',
        description: 'Магазин, предлагающий разнообразный выбор.',
        email: 'merchant5@example.com',
        phone: '567-890-1234'
    }
];

const getSuppliers= () => {
    return suppliers
};

export default getSuppliers
