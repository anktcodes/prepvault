import { createClient } from "@supabase/supabase-js";
import { crypto } from "https://deno.land/std@0.177.0/crypto/mod.ts";
import { encodeHex } from "https://deno.land/std@0.177.0/encoding/hex.ts";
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

    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const key = new TextEncoder().encode(
      Deno.env.get("RAZORPAY_KEY_SECRET") ?? "",
    );
    const message = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.sign("HMAC", key, message);
    const expectedSignature = encodeHex(hashBuffer);

    if (expectedSignature !== razorpay_signature) {
      throw new Error("Invalid payment signature");
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    await supabaseAdmin
      .from("payments")
      .update({
        razorpay_payment_id,
        razorpay_signature,
        status: "paid",
        email: user.email,
      })
      .eq("razorpay_order_id", razorpay_order_id);

    await supabaseAdmin.from("user_access").upsert(
      {
        user_id: user.id,
        email: user.email,
        is_paid: true,
        purchased_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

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
