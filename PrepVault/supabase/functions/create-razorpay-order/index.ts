import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";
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

    const razorpay = new Razorpay({
      key_id: Deno.env.get("RAZORPAY_KEY_ID") ?? "",
      key_secret: Deno.env.get("RAZORPAY_KEY_SECRET") ?? "",
    });

    const amount = 9900; // ₹99.00 in paise
    const currency = "INR";

    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt: `rcpt_${user.id.substring(0, 10)}_${Date.now()}`,
    });

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    await supabaseAdmin.from("payments").insert({
      user_id: user.id,
      email: user.email,
      razorpay_order_id: order.id,
      amount,
      currency,
      status: "pending",
    });

    return new Response(
      JSON.stringify({
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: Deno.env.get("RAZORPAY_KEY_ID"),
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
