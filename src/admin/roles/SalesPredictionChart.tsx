import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, Card, Col, Empty, Row, Spin, Statistic, Typography } from 'antd';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { fetchMerchants } from '../../api/merchants';
import { fetchOrders } from '../../api/orders';
import { fetchProducts } from '../../api/products';
import type { ApiId, OrderItemView, OrderView } from '../../api/commerce';
import type { Merchant, ProductView } from '../../api/catalog';
import { getApiErrorMessage } from '../../api/errors';
import type { UserRole } from '../../api/session';
import AdminSurface from '../../components/ui/AdminSurface';
import { formatCurrency } from '../../shared/lib/formatCurrency';
import useMerchantProfile from '../../hooks/useMerchantProfile';
import './SalesPredictionChart.css';

const { Text } = Typography;

const CHART_COLORS = ['#2f6f64', '#c86f3d', '#4f6fb3', '#b9576b', '#6c7a43', '#7a5aa8', '#c49a3d', '#3f8796'];

interface AnalyticsState {
  user: {
    role: UserRole | '';
  };
}

interface MerchantProfileState {
  merchantId?: ApiId | null;
}

interface LookupEntity {
  [key: string]: unknown;
}

interface RevenueRow {
  orderId?: ApiId;
  date: string;
  product: string;
  shop: string;
  status: string;
  merchantId?: ApiId | null;
  amount: number;
  quantity: number;
}

interface MetricAccumulator {
  amount: number;
  quantity: number;
  count: number;
  orderIds: Set<ApiId>;
}

interface MetricRow {
  amount: number;
  quantity: number;
  orders: number;
  count: number;
  averageOrder: number;
  value: number;
  date?: string;
  status?: string;
  product?: string;
  shop?: string;
  [key: string]: string | number | undefined;
}

interface TooltipPayloadEntry {
  dataKey?: string | number;
  name?: string | number;
  value?: string | number;
  color?: string;
}

interface AnalyticsTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string | number;
  language?: string;
  currencyKeys?: Array<string | number>;
  currencyNames?: Array<string | number>;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  emptyDescription: string;
  children?: ReactNode;
}

interface ChartCardConfig {
  key: string;
  title: string;
  subtitle?: string;
  empty: boolean;
  content: ReactNode;
}

const getOrderDateKey = (value?: unknown): string => {
  if (!value) return 'Unknown';
  return String(value).split('T')[0];
};

const getEntityId = <T extends LookupEntity>(item: T | undefined, keys: string[]): unknown => {
  const key = keys.find((candidate) => item?.[candidate] !== undefined && item?.[candidate] !== null);
  return key ? item?.[key] : undefined;
};

const buildLookup = <T extends LookupEntity>(items: T[], keys: string[]): Map<string, T> => {
  const lookup = new Map<string, T>();
  items.forEach((item) => {
    const id = getEntityId(item, keys);
    if (id !== undefined && id !== null) {
      lookup.set(String(id), item);
    }
  });
  return lookup;
};

const getProductMerchantId = (product: ProductView | undefined): ApiId | undefined => (
  product?.merchantId ?? product?.merchant ?? undefined
);

const getOrderDateValue = (order: OrderView): unknown => order.orderDate
  ?? order.purchaseDate
  ?? order.createdAt;

const getOrderItemProductName = (item: OrderItemView, product: ProductView | undefined): string => (
  item.name
  || (typeof item.productName === 'string' ? item.productName : '')
  || product?.name
  || product?.productName
  || 'Unknown product'
);

const buildRevenueRows = (
  orders: OrderView[],
  role: UserRole | '',
  merchantId: ApiId | null | undefined,
  products: ProductView[],
  merchants: Merchant[],
): RevenueRow[] => {
  const productById = buildLookup<ProductView>(products, ['id', 'productId']);
  const merchantById = buildLookup<Merchant>(merchants, ['merchantId', 'id']);

  return orders.flatMap((order) => (
    (order.items || [])
      .map((item) => {
        const product = productById.get(String(item.productId ?? ''));
        const itemMerchantId = item.merchantId ?? getProductMerchantId(product);
        const merchant = merchantById.get(String(itemMerchantId ?? ''));
        const price = Number(item.price ?? item.productPrice ?? product?.price ?? 0);
        const quantity = Number(item.quantity ?? item.qty ?? 0);

        return {
          orderId: order.id ?? order.orderId,
          date: getOrderDateKey(getOrderDateValue(order)),
          product: getOrderItemProductName(item, product),
          shop: item.shopName || product?.shopName || merchant?.shopName || 'Unassigned',
          status: role === 'merchant' ? (item.fulfillmentStatus || order.status || 'Pending') : (order.status || 'Pending'),
          merchantId: itemMerchantId,
          amount: price * quantity,
          quantity,
        };
      })
      .filter((item) => role !== 'merchant' || String(item.merchantId) === String(merchantId))
  ));
};

const addToMetric = (map: Map<string, MetricAccumulator>, key: string | undefined, row: RevenueRow) => {
  const metricKey = key || 'Unknown';
  const current = map.get(metricKey) || { amount: 0, quantity: 0, count: 0, orderIds: new Set<ApiId>() };

  if (row.orderId !== undefined && row.orderId !== null) {
    current.orderIds.add(row.orderId);
  }

  map.set(metricKey, {
    amount: current.amount + row.amount,
    quantity: current.quantity + row.quantity,
    count: current.count + 1,
    orderIds: current.orderIds,
  });
};

const metricRows = (
  map: Map<string, MetricAccumulator>,
  keyName: 'date' | 'status' | 'product' | 'shop',
  valueName: 'amount' | 'quantity' | 'orders' | 'count' = 'amount',
): MetricRow[] => (
  Array.from(map.entries())
    .map(([key, metric]) => {
      const orders = metric.orderIds.size || metric.count;
      const amount = Number(metric.amount.toFixed(2));
      const quantity = metric.quantity;

      return {
        [keyName]: key,
        amount,
        quantity,
        orders,
        count: metric.count,
        averageOrder: orders ? Number((metric.amount / orders).toFixed(2)) : 0,
        value: valueName === 'quantity'
          ? quantity
          : valueName === 'orders'
            ? orders
            : valueName === 'count'
              ? metric.count
              : amount,
      };
    })
    .sort((a, b) => b.value - a.value)
);

const sortDateRows = (rows: MetricRow[]): MetricRow[] => (
  [...rows].sort((a, b) => {
    if (a.date === 'Unknown') return 1;
    if (b.date === 'Unknown') return -1;
    return String(a.date || '').localeCompare(String(b.date || ''));
  })
);

const formatDateLabel = (value?: string | number, language?: string): string => {
  if (!value || value === 'Unknown') return String(value || 'Unknown');
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(language || undefined, { month: 'short', day: 'numeric' }).format(date);
};

const formatCompactNumber = (value?: string | number, language?: string): string => (
  new Intl.NumberFormat(language || undefined, {
    notation: Math.abs(Number(value || 0)) >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(Number(value || 0))
);

function AnalyticsTooltip({
  active,
  payload,
  label,
  language,
  currencyKeys = [],
  currencyNames = [],
}: AnalyticsTooltipProps) {
  if (!active || !payload?.length) return null;

  return (
    <div className="analytics-tooltip">
      {label && <div className="analytics-tooltip-title">{formatDateLabel(label, language)}</div>}
      {payload.map((entry) => {
        const isCurrency = currencyKeys.includes(entry.dataKey || '') || currencyNames.includes(entry.name || '');
        const formattedValue = isCurrency
          ? formatCurrency(Number(entry.value || 0), language)
          : formatCompactNumber(entry.value, language);

        return (
          <div className="analytics-tooltip-row" key={`${entry.dataKey || entry.name}-${entry.name}`}>
            <span className="analytics-tooltip-dot" style={{ background: entry.color }} />
            <span>{entry.name}</span>
            <strong>{formattedValue}</strong>
          </div>
        );
      })}
    </div>
  );
}

function ChartCard({ title, subtitle, emptyDescription, children }: ChartCardProps) {
  return (
    <Card
      bordered={false}
      className="analytics-chart-card"
      title={(
        <div className="analytics-chart-heading">
          <Text strong>{title}</Text>
          {subtitle && <Text type="secondary">{subtitle}</Text>}
        </div>
      )}
    >
      {children ? (
        <div className="analytics-chart-frame">{children}</div>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyDescription} />
      )}
    </Card>
  );
}

export default function SalesPredictionChart() {
  const { role } = useSelector((state: AnalyticsState) => state.user);
  const { merchantId } = useMerchantProfile() as MerchantProfileState;
  const { t, i18n } = useTranslation();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [products, setProducts] = useState<ProductView[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    if (role === 'merchant' && !merchantId) return;
    setLoading(true);
    setError('');
    try {
      const [orderItems, productItems, merchantItems] = await Promise.all([
        fetchOrders(),
        fetchProducts(role === 'merchant' && merchantId ? { merchantId } : {}),
        role === 'admin' ? fetchMerchants() : Promise.resolve([]),
      ]);
      setOrders(orderItems || []);
      setProducts(productItems || []);
      setMerchants(merchantItems || []);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, t('analytics.loadFailed', 'Analytics data could not be loaded.')));
    } finally {
      setLoading(false);
    }
  }, [merchantId, role, t]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const revenueRows = useMemo(
    () => buildRevenueRows(orders, role, merchantId, products, merchants),
    [merchantId, merchants, orders, products, role],
  );

  const analytics = useMemo(() => {
    const byDate = new Map<string, MetricAccumulator>();
    const byStatus = new Map<string, MetricAccumulator>();
    const byProduct = new Map<string, MetricAccumulator>();
    const byShop = new Map<string, MetricAccumulator>();

    revenueRows.forEach((row) => {
      addToMetric(byDate, row.date, row);
      addToMetric(byStatus, row.status, row);
      addToMetric(byProduct, row.product, row);
      addToMetric(byShop, row.shop, row);
    });

    return {
      revenueByDate: sortDateRows(metricRows(byDate, 'date')),
      statusRevenue: metricRows(byStatus, 'status'),
      topProductRevenue: metricRows(byProduct, 'product').slice(0, 8),
      topProductUnits: metricRows(byProduct, 'product', 'quantity').slice(0, 8),
      topProductOrders: metricRows(byProduct, 'product', 'orders').slice(0, 8),
      topShopRevenue: metricRows(byShop, 'shop').slice(0, 8),
      topShopOrders: metricRows(byShop, 'shop', 'orders').slice(0, 8),
    };
  }, [revenueRows]);

  const totals = useMemo(() => {
    const orderIds = new Set(revenueRows.map((row) => row.orderId).filter(Boolean));
    const revenue = revenueRows.reduce((sum, row) => sum + row.amount, 0);
    const ordersCount = orderIds.size;

    return {
      revenue,
      orders: ordersCount,
      items: revenueRows.reduce((sum, row) => sum + row.quantity, 0),
      averageOrder: ordersCount ? revenue / ordersCount : 0,
    };
  }, [revenueRows]);

  const axisTick = { fill: '#6f665f', fontSize: 11 };
  const gridStroke = 'rgba(33, 28, 23, 0.1)';

  const tooltip = (options: Pick<AnalyticsTooltipProps, 'currencyKeys' | 'currencyNames'> = {}) => (
    <Tooltip
      content={<AnalyticsTooltip language={i18n.language} {...options} />}
      cursor={{ fill: 'rgba(47, 111, 100, 0.08)' }}
    />
  );

  const renderDailyFlowChart = () => (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={analytics.revenueByDate} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(value: string | number) => formatDateLabel(value, i18n.language)} tick={axisTick} tickLine={false} axisLine={false} />
        <YAxis yAxisId="revenue" tickFormatter={(value: string | number) => formatCompactNumber(value, i18n.language)} tick={axisTick} tickLine={false} axisLine={false} width={48} />
        <YAxis yAxisId="orders" orientation="right" tickFormatter={(value: string | number) => formatCompactNumber(value, i18n.language)} tick={axisTick} tickLine={false} axisLine={false} width={34} />
        {tooltip({ currencyNames: ['Revenue'] })}
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar yAxisId="revenue" dataKey="amount" name="Revenue" fill={CHART_COLORS[0]} radius={[5, 5, 0, 0]} maxBarSize={34} />
        <Line yAxisId="orders" type="monotone" dataKey="orders" name="Orders" stroke={CHART_COLORS[1]} strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );

  const renderAreaChart = (dataKey: keyof MetricRow, name: string, color: string, currency = false) => (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={analytics.revenueByDate} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(value: string | number) => formatDateLabel(value, i18n.language)} tick={axisTick} tickLine={false} axisLine={false} />
        <YAxis tickFormatter={(value: string | number) => formatCompactNumber(value, i18n.language)} tick={axisTick} tickLine={false} axisLine={false} width={48} />
        {tooltip(currency ? { currencyNames: [name] } : {})}
        <Area type="monotone" dataKey={dataKey} name={name} stroke={color} fill={color} fillOpacity={0.18} strokeWidth={3} />
      </AreaChart>
    </ResponsiveContainer>
  );

  const renderPieChart = () => (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
        {tooltip({ currencyKeys: ['value'] })}
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Pie
          data={analytics.statusRevenue}
          dataKey="value"
          nameKey="status"
          innerRadius="56%"
          outerRadius="78%"
          paddingAngle={3}
          stroke="#fffaf0"
          strokeWidth={2}
        >
          {analytics.statusRevenue.map((entry, index) => (
            <Cell key={entry.status} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );

  const renderHorizontalBarChart = (
    data: MetricRow[],
    labelKey: 'product' | 'shop' | 'status',
    valueName: string,
    currency = false,
  ) => (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={(value: string | number) => formatCompactNumber(value, i18n.language)} tick={axisTick} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey={labelKey} width={108} tick={axisTick} tickLine={false} axisLine={false} />
        {tooltip(currency ? { currencyKeys: ['value'] } : {})}
        <Bar dataKey="value" name={valueName} radius={[0, 6, 6, 0]} barSize={15}>
          {data.map((entry, index) => (
            <Cell key={entry[labelKey] || `${labelKey}-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );

  const emptyChartText = t('analytics.noChartData', 'No chart data yet.');
  const hasRevenue = analytics.revenueByDate.length > 0;

  const chartCards: ChartCardConfig[] = [
    {
      key: 'daily-flow',
      title: t('analytics.dailyFlow', 'Daily revenue and orders'),
      empty: !analytics.revenueByDate.length,
      content: renderDailyFlowChart(),
    },
    {
      key: 'daily-units',
      title: t('analytics.unitsByDay', 'Units by day'),
      empty: !analytics.revenueByDate.length,
      content: renderAreaChart('quantity', t('analytics.itemsSold', 'Items sold'), CHART_COLORS[2]),
    },
    {
      key: 'average-order',
      title: t('analytics.averageOrderTrend', 'Average order trend'),
      empty: !analytics.revenueByDate.length,
      content: renderAreaChart('averageOrder', t('analytics.averageOrder', 'Average order'), CHART_COLORS[3], true),
    },
    {
      key: 'status-revenue',
      title: t('analytics.orderStatusRevenue', 'Revenue by order status'),
      empty: !analytics.statusRevenue.length,
      content: renderPieChart(),
    },
    {
      key: 'product-revenue',
      title: t('analytics.topProductRevenue', 'Top product revenue'),
      empty: !analytics.topProductRevenue.length,
      content: renderHorizontalBarChart(analytics.topProductRevenue, 'product', t('analytics.revenue', 'Revenue'), true),
    },
    {
      key: 'product-units',
      title: t('analytics.topProductUnits', 'Top product units'),
      empty: !analytics.topProductUnits.length,
      content: renderHorizontalBarChart(analytics.topProductUnits, 'product', t('analytics.itemsSold', 'Items sold')),
    },
    {
      key: role === 'admin' ? 'shop-revenue' : 'status-bars',
      title: role === 'admin' ? t('analytics.topShops', 'Top shops') : t('analytics.statusRevenueBars', 'Status revenue detail'),
      empty: role === 'admin' ? !analytics.topShopRevenue.length : !analytics.statusRevenue.length,
      content: role === 'admin'
        ? renderHorizontalBarChart(analytics.topShopRevenue, 'shop', t('analytics.revenue', 'Revenue'), true)
        : renderHorizontalBarChart(analytics.statusRevenue, 'status', t('analytics.revenue', 'Revenue'), true),
    },
    {
      key: role === 'admin' ? 'shop-orders' : 'product-orders',
      title: role === 'admin' ? t('analytics.shopOrders', 'Shop order volume') : t('analytics.productOrders', 'Product order touches'),
      empty: role === 'admin' ? !analytics.topShopOrders.length : !analytics.topProductOrders.length,
      content: role === 'admin'
        ? renderHorizontalBarChart(analytics.topShopOrders, 'shop', t('analytics.orders', 'Orders'))
        : renderHorizontalBarChart(analytics.topProductOrders, 'product', t('analytics.orders', 'Orders')),
    },
  ];

  const chartPages: ChartCardConfig[][] = [];
  for (let index = 0; index < chartCards.length; index += 4) {
    chartPages.push(chartCards.slice(index, index + 4));
  }

  return (
    <AdminSurface
      eyebrow={t('analytics.eyebrow', 'Analytics')}
      title={role === 'merchant' ? t('manager.storeRevenue', 'Store revenue') : t('manager.systemRevenue', 'System revenue')}
      subtitle={role === 'merchant'
        ? t('manager.storeRevenueSubtitle', 'See order revenue generated by products from your shop.')
        : t('manager.systemRevenueSubtitle', 'See revenue, order count, and item movement across the whole system.')}
      actions={null}
    >
      <Row gutter={[14, 14]} className="analytics-stat-grid">
        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false}>
            <Statistic title={t('analytics.revenue', 'Revenue')} value={formatCurrency(totals.revenue, i18n.language)} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false}>
            <Statistic title={t('analytics.orders', 'Orders')} value={totals.orders} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false}>
            <Statistic title={t('analytics.itemsSold', 'Items sold')} value={totals.items} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card bordered={false}>
            <Statistic title={t('analytics.averageOrder', 'Average order')} value={formatCurrency(totals.averageOrder, i18n.language)} />
          </Card>
        </Col>
      </Row>

      {error && <Alert message={t('analytics.unavailable', 'Analytics unavailable')} description={error} type="error" showIcon className="analytics-alert" />}
      {loading && <Spin />}

      {!loading && !error && hasRevenue && (
        <div className="analytics-pages" aria-label={t('analytics.chartPages', 'Revenue analytics charts')}>
          {chartPages.map((page, pageIndex) => (
            <section className="analytics-chart-page" key={`page-${pageIndex}`}>
              {page.map((chart) => (
                <ChartCard
                  key={chart.key}
                  title={chart.title}
                  subtitle={chart.subtitle}
                  emptyDescription={emptyChartText}
                >
                  {!chart.empty && chart.content}
                </ChartCard>
              ))}
            </section>
          ))}
        </div>
      )}

      {!loading && !error && !hasRevenue && (
        <Empty description={role === 'merchant' ? t('analytics.noStoreRevenue', 'No store revenue is available yet.') : t('analytics.noSystemRevenue', 'No system revenue is available yet.')} />
      )}
    </AdminSurface>
  );
}
