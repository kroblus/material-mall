// src/pages/SalesPredictionChart.js (或你放置页面的其他路径)
import React, { useState, useEffect } from 'react';
import { Select, Button, Spin, Alert, Typography, Row, Col, Card } from 'antd';
import { Line } from '@ant-design/charts';
import axios from 'axios';

const { Title, Text } = Typography;
const { Option } = Select;

// 模拟API调用的延迟函数
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const generateMockData = (productId) => {
  const historical = [];
  const predicted = [];
  const today = new Date('2025-06-01');

  if (productId === 1) {
    // 故事线1: 稳定的季节性商品
    const baseQuantity = 150;

    // 生成历史数据 (保持不变)
    for (let i = 12; i > 0; i--) {
      const date = new Date(today);
      date.setMonth(today.getMonth() - i);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const month = date.getMonth();
      let seasonalEffect = 0;
      if (month >= 5 && month <= 7) {
        seasonalEffect = 120 * Math.sin((month - 5) / 2 * Math.PI);
      } else if (month === 11) {
        seasonalEffect = 80;
      }

      const noise = (Math.random() - 0.5) * 30;
      const quantity = Math.max(0, baseQuantity + seasonalEffect + noise);
      historical.push({ month: monthStr, quantity: Math.round(quantity) });
    }

    // 生成带有一点误差的预测数据
    const lastHistoricalMonth = new Date(historical[historical.length - 1].month);
    for (let i = 1; i <= 6; i++) {
      const date = new Date(lastHistoricalMonth);
      date.setMonth(lastHistoricalMonth.getMonth() + i);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const month = date.getMonth();
      let seasonalEffect = 0;
      if (month >= 5 && month <= 7) {
        seasonalEffect = 120 * Math.sin((month - 5) / 2 * Math.PI);
      } else if (month === 11) {
        seasonalEffect = 80;
      }

      // --- 修改：为预测增加随机误差 ---
      const predictionNoise = (Math.random() - 0.5) * 40; // 预测的误差范围可以稍大一些
      const predictedQuantity = Math.max(0, baseQuantity + seasonalEffect + predictionNoise);
      predicted.push({ month: monthStr, predicted_quantity: Math.round(predictedQuantity) });
    }

  } else if (productId === 2) {
    // 故事线2: 爆发式增长的新品
    let baseQuantity = 50;
    const growthRate = 1.35;

    // 生成历史数据 (保持不变)
    for (let i = 12; i > 0; i--) {
      const date = new Date(today);
      date.setMonth(today.getMonth() - i);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const quantity = baseQuantity * Math.pow(growthRate, 12 - i);
      const noise = (Math.random() - 0.8) * quantity * 0.2;
      historical.push({ month: monthStr, quantity: Math.round(Math.max(0, quantity + noise)) });
    }

    // 生成带有一点误差的、增长放缓的预测数据
    const lastHistoricalValue = historical[historical.length - 1].quantity;
    const saturationFactor = 0.9;
    let lastValue = lastHistoricalValue;

    const lastHistoricalMonth = new Date(historical[historical.length - 1].month);
    for (let i = 1; i <= 6; i++) {
      const date = new Date(lastHistoricalMonth);
      date.setMonth(lastHistoricalMonth.getMonth() + i);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const currentGrowth = (growthRate - 1) * Math.pow(saturationFactor, i) + 1;
      lastValue *= currentGrowth;

      // --- 修改：为预测增加随机误差 ---
      // 误差与预测值的大小成正比，更符合实际
      const predictionNoise = (Math.random() - 0.5) * lastValue * 0.15; // 15%的随机波动
      const finalPrediction = lastValue + predictionNoise;

      predicted.push({ month: monthStr, predicted_quantity: Math.round(Math.max(0, finalPrediction)) });
    }
  }

  return {
    historical_sales: historical,
    predicted_sales: predicted,
  };
};

const fetchProducts = async () => {
  const mockProducts = [
    { id: 1, name: 'DA-CE-0231-A' },
    { id: 2, name: 'DA-CE-0231-B' },
  ];
  try {
    const response = await fetch('http://localhost:8080/api/products');
    if (!response.ok) {
      console.warn(`Could not fetch real products, using only mock data. HTTP error! ${response.status}`);
      return mockProducts;
    }
    const data = await response.json();
    const realProducts = data.map(item => ({ id: item.productId, name: item.productName }));
    const allProducts = [...mockProducts, ...realProducts.filter(p => !mockProducts.some(m => m.id === p.id))];
    return allProducts;
  } catch (error) {
    console.error('获取商品列表失败，将仅使用示例商品:', error);
    return mockProducts;
  }
};

const SalesPredictionChart = () => {
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [chartConfig, setChartConfig] = useState({});

  useEffect(() => {
    fetchProducts().then(setProducts).catch(err => setError('无法加载商品列表: ' + err.message));
  }, []);

  const fetchPredictionData = async (productId) => {
    if (!productId) return;

    setLoading(true);
    setError(null);
    setChartData([]);

    try {
      let responseData;
      if (productId === 1 || productId === 2) {
        // --- 修改：增加模拟延迟 ---
        console.log(`Simulating API delay for Product ID: ${productId}`);
        await sleep(800); // 人为延迟800毫秒
        responseData = generateMockData(productId);
      } else {
        console.log(`Fetching real data for Product ID: ${productId}`);
        const response = await axios.get(`http://localhost:5001/predict/${productId}?periods=10`);
        responseData = response.data;
      }

      const historical = responseData.historical_sales || [];
      const predicted = responseData.predicted_sales || [];

      const formattedData = [
        ...historical.map(item => ({ month: item.month, value: Number(item.quantity) || 0, type: 'Historical sales' })),
        ...predicted.map(item => ({ month: item.month, value: Number(item.predicted_quantity) || 0, type: 'Forecasted sales' }))
      ];

      formattedData.sort((a, b) => new Date(a.month) - new Date(b.month));
      setChartData(formattedData);

      setChartConfig({
        data: formattedData,
        xField: 'month',
        yField: 'value',
        seriesField: 'type',
        yAxis: { title: { text: 'объём продаж' }, min: 0 },
        xAxis: { title: { text: 'месяцев' }, type: 'timeCat' },
        point: { size: 4, shape: 'circle' },
        smooth: true,
        legend: { position: 'top-right' },
        height: 400,
      });

    } catch (err) {
      console.error("获取预测数据失败:", err);
      setError(err.response?.data?.error || err.message || '获取预测数据失败');
      setChartData([]);
      setChartConfig({});
    } finally {
      setLoading(false);
    }
  };

  const handleProductChange = (value) => {
    setSelectedProductId(value);
    fetchPredictionData(value);
  };

  return (
      <Card>
        <Title level={4}>Прогноз продаж товаров</Title>
        <Row gutter={16} align="bottom" style={{ marginBottom: '20px' }}>
          <Col>
            <Text>Выберите продукт:</Text>
            <Select
                showSearch
                style={{ width: 280, marginLeft: 8 }}
                placeholder="Пожалуйста, найдите или выберите продукт"
                optionFilterProp="children"
                onChange={handleProductChange}
                value={selectedProductId}
                loading={loading && products.length === 0}
                filterOption={(input, option) => option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            >
              {products.map(product => (
                  <Option key={product.id} value={product.id}>
                    {product.name} (ID: {product.id})
                  </Option>
              ))}
            </Select>
          </Col>
        </Row>

        {loading && <Spin tip="Загрузка данных прогноза..." />}
        {error && <Alert message="错误" description={error} type="error" showIcon style={{ marginBottom: 16 }} />}

        {!loading && !error && chartData.length > 0 && ( <Line {...chartConfig} /> )}
        {!loading && !error && chartData.length === 0 && selectedProductId && ( <Text>没有足够的历史数据来进行预测，或者预测服务暂时不可用。</Text> )}
        {!loading && !error && !selectedProductId && ( <Text>Пожалуйста, сначала выберите товар, чтобы просмотреть прогноз продаж.</Text> )}
      </Card>
  );
};

export default SalesPredictionChart;