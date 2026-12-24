import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";
import { serve } from "std/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const BASE_AMOUNT_PAISE = 9900; // ₹99.00 in paise

interface DiscountRow {
  code: string;
  discount_percent: number;
  final_amount_paise: number | null;
  partner_name: string | null;
  is_active: boolean;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
}

async function resolveDiscount(
  supabaseAdmin: ReturnType<typeof createClient>,
  rawCode?: string | null,
): Promise<
  | {
      valid: true;
      code: string;
      discount_percent: number;
      partner_name: string | null;
      original_amount: number;
      discount_amount: number;
      final_amount: number;
    }
  | { valid: false; error: string }
> {
  const code = (rawCode ?? "").trim().toUpperCase();
  if (!code) {
    return { valid: false, error: "Please enter a discount code" };
  }

  const { data, error } = await supabaseAdmin
    .from("discount_codes")
    .select(
      "code, discount_percent, final_amount_paise, partner_name, is_active, max_uses, used_count, expires_at",
    )
    .eq("code", code)
    .maybeSingle();

  if (error || !data) {
    return { valid: false, error: "Invalid discount code" };
  }

  const row = data as DiscountRow;

  if (!row.is_active) {
    return { valid: false, error: "This code is no longer active" };
  }

  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
    return { valid: false, error: "This code has expired" };
  }

  if (row.max_uses !== null && row.used_count >= row.max_uses) {
    return { valid: false, error: "This code has reached its usage limit" };
  }

  const computedAmount =
    row.final_amount_paise !== null && row.final_amount_paise >= 100
      ? row.final_amount_paise
      : Math.max(
          100,
          Math.round((BASE_AMOUNT_PAISE * (100 - row.discount_percent)) / 100),
        );

  const finalAmount = Math.min(BASE_AMOUNT_PAISE, computedAmount);
  const discountAmount = Math.max(0, BASE_AMOUNT_PAISE - finalAmount);

  return {
    valid: true,
    code: row.code,
    discount_percent: row.discount_percent,
    partner_name: row.partner_name,
    original_amount: BASE_AMOUNT_PAISE,
    discount_amount: discountAmount,
    final_amount: finalAmount,
  };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing Authorization header");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized user");

    let body: { action?: string; coupon_code?: string } = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Lightweight validation mode (called when user taps "Apply")
    if (body.action === "validate") {
      const result = await resolveDiscount(supabaseAdmin, body.coupon_code);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Re-validate coupon server-side before creating the Razorpay order
    let amount = BASE_AMOUNT_PAISE;
    let appliedCode: string | null = null;
    let discountAmount = 0;

    if (body.coupon_code && body.coupon_code.trim()) {
      const check = await resolveDiscount(supabaseAdmin, body.coupon_code);
      if (!check.valid) {
        return new Response(JSON.stringify({ error: check.error }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      amount = check.final_amount;
      appliedCode = check.code;
      discountAmount = check.discount_amount;
    }

    const razorpay = new Razorpay({
      key_id: Deno.env.get("RAZORPAY_KEY_ID") ?? "",
      key_secret: Deno.env.get("RAZORPAY_KEY_SECRET") ?? "",
    });

    const currency = "INR";

    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt: `rcpt_${user.id.substring(0, 10)}_${Date.now()}`,
      notes: appliedCode ? { discount_code: appliedCode } : undefined,
    });

    await supabaseAdmin.from("payments").insert({
      user_id: user.id,
      email: user.email,
      razorpay_order_id: order.id,
      amount,
      currency,
      status: "pending",
      discount_code: appliedCode,
      discount_amount: discountAmount,
    });

    return new Response(
      JSON.stringify({
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: Deno.env.get("RAZORPAY_KEY_ID"),
        discount_code: appliedCode,
        discount_amount: discountAmount,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: unknown) {
    const error = err as Error;
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
