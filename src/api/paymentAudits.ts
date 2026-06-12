import apiClient from './client';
import type { ApiId } from './commerce';
import type { PaymentAuditEvent } from './engagement';

export const fetchAdminSettlementPaymentAudits = async (
  merchantOrderGroupId: ApiId,
): Promise<PaymentAuditEvent[]> => {
  const response = await apiClient.get<PaymentAuditEvent[]>(
    `/api/admin/payment-audits/settlements/${encodeURIComponent(String(merchantOrderGroupId))}`,
  );
  return response.data;
};

export const fetchAdminRefundPaymentAudits = async (
  merchantRefundRecordId: ApiId,
): Promise<PaymentAuditEvent[]> => {
  const response = await apiClient.get<PaymentAuditEvent[]>(
    `/api/admin/payment-audits/refunds/${encodeURIComponent(String(merchantRefundRecordId))}`,
  );
  return response.data;
};

export const fetchAdminPaymentAudits = async (
  paymentReference: ApiId,
): Promise<PaymentAuditEvent[]> => {
  const response = await apiClient.get<PaymentAuditEvent[]>(
    `/api/admin/payment-audits/payments/${encodeURIComponent(String(paymentReference))}`,
  );
  return response.data;
};
