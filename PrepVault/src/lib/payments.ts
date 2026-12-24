import { supabase } from "./supabase";

export type RazorpayOrder = {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  discount_code?: string | null;
  discount_amount?: number;
};

export type CouponValidationResult =
  | {
      valid: true;
      code: string;
      discount_percent: number;
      partner_name: string | null;
      original_amount: number;
      discount_amount: number;
      final_amount: number;
    }
  | {
      valid: false;
      error: string;
    };

export type RazorpayPaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

async function extractFunctionError(
  error: any,
  fallback: string,
): Promise<string> {
  try {
    if (error?.context && typeof error.context.json === "function") {
      const body = await error.context.json();
      if (body?.error) return String(body.error);
      if (body?.message) return String(body.message);
    }
  } catch {
    // ignore JSON parse failure and fall back to error.message
  }
  return error?.message || fallback;
}

export async function validateCoupon(
  couponCode: string,
): Promise<CouponValidationResult> {
  const { data, error } = await supabase.functions.invoke(
    "create-razorpay-order",
    {
      body: {
        action: "validate",
        coupon_code: couponCode.trim().toUpperCase(),
      },
    },
  );

  if (error) {
    return {
      valid: false,
      error: await extractFunctionError(error, "Could not validate code"),
    };
  }

  return data as CouponValidationResult;
}

export async function createPaymentOrder(
  couponCode?: string,
): Promise<RazorpayOrder> {
  const { data, error } = await supabase.functions.invoke(
    "create-razorpay-order",
    {
      body: couponCode ? { coupon_code: couponCode.trim().toUpperCase() } : {},
    },
  );

  if (error) {
    throw new Error(
      await extractFunctionError(error, "Could not create payment order"),
    );
  }

  if (!data?.order_id || !data?.key_id) {
    throw new Error(data?.error || "Invalid order response");
  }

  return data as RazorpayOrder;
}

export async function verifyPayment(
  payment: RazorpayPaymentResponse,
): Promise<void> {
  const { data, error } = await supabase.functions.invoke(
    "verify-razorpay-payment",
    {
      body: payment,
    },
  );

  if (error) {
    throw new Error(
      await extractFunctionError(error, "Payment verification failed"),
    );
  }

  if (!data?.success) {
    throw new Error(data?.error || "Payment could not be verified");
  }
}
