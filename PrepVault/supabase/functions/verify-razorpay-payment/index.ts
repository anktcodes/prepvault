import { createClient } from "@supabase/supabase-js";
import { serve } from "std/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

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

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new Error("Missing Razorpay payment verification fields");
    }

    const razorpaySecret = Deno.env.get("RAZORPAY_KEY_SECRET") ?? "";
    if (!razorpaySecret) {
      throw new Error("RAZORPAY_KEY_SECRET is not configured");
    }

    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const keyBytes = new TextEncoder().encode(razorpaySecret);
    const cryptoKey = await globalThis.crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const message = new TextEncoder().encode(text);
    const hashBuffer = await globalThis.crypto.subtle.sign(
      "HMAC",
      cryptoKey,
      message,
    );
    const expectedSignature = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    if (expectedSignature !== razorpay_signature) {
      throw new Error("Invalid payment signature");
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: updatedPayment, error: paymentUpdateError } =
      await supabaseAdmin
        .from("payments")
        .update({
          razorpay_payment_id,
          razorpay_signature,
          status: "paid",
          email: user.email,
        })
        .eq("razorpay_order_id", razorpay_order_id)
        .select("discount_code")
        .maybeSingle();

    if (paymentUpdateError) {
      throw new Error(`Failed to update payment: ${paymentUpdateError.message}`);
    }

    // Only increment coupon usage count after signature verification succeeds
    if (updatedPayment?.discount_code) {
      const { error: incError } = await supabaseAdmin.rpc(
        "increment_discount_code_usage",
        { p_code: updatedPayment.discount_code },
      );
      if (incError) {
        console.error("Failed to increment discount code usage:", incError);
      }
    }

    const { error: accessUpsertError } = await supabaseAdmin
      .from("user_access")
      .upsert(
        {
          user_id: user.id,
          email: user.email,
          is_paid: true,
          purchased_at: new Date().toISOString(),
          discount_code: updatedPayment?.discount_code ?? null,
        },
        { onConflict: "user_id" },
      );

    if (accessUpsertError) {
      throw new Error(`Failed to grant access: ${accessUpsertError.message}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    const error = err as Error;
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
