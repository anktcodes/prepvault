import { createClient } from "@supabase/supabase-js";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const CHUNK_SIZE = 100;

interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  target?: "all" | "free" | "paid" | string;
  target_user_id?: string | null;
}

interface WebhookPayload {
  type?: string;
  table?: string;
  record?: NotificationRecord;
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

function isExpoPushToken(token: string): boolean {
  return (
    typeof token === "string" &&
    (token.startsWith("ExponentPushToken[") ||
      token.startsWith("ExpoPushToken[")) &&
    token.endsWith("]")
  );
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Verify shared webhook secret so arbitrary callers cannot trigger broadcasts
  const expectedSecret = Deno.env.get("NOTIFICATION_WEBHOOK_SECRET");
  const providedSecret = req.headers.get("x-webhook-secret") ?? "";
  if (!expectedSecret || !timingSafeEqual(providedSecret, expectedSecret)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ error: "Missing Supabase server configuration" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  let record: NotificationRecord | undefined;
  try {
    const payload = (await req.json()) as WebhookPayload;
    record = payload.record;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!record?.id || !record.title?.trim() || !record.body?.trim()) {
    return new Response(
      JSON.stringify({ error: "Missing record id, title, or body" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const updateNotificationStatus = async (
    sentCount: number,
    status: "sent" | "partial" | "no_tokens" | "failed",
  ) => {
    const { error } = await supabase
      .from("notifications")
      .update({ sent_count: sentCount, status })
      .eq("id", record!.id);
    if (error) {
      console.error("Failed to update notification status:", error);
    }
  };

  try {
    const target = (record.target || "all").toLowerCase();

    // 1. Fetch push tokens (narrowed to a specific user if target_user_id is set)
    let tokenQuery = supabase
      .from("push_tokens")
      .select("user_id, token");

    if (record.target_user_id) {
      tokenQuery = tokenQuery.eq("user_id", record.target_user_id);
    }

    const { data: tokenRows, error: tokenError } = await tokenQuery;
    if (tokenError) throw tokenError;

    let candidateRows = (tokenRows ?? []).filter((r) =>
      isExpoPushToken(r.token),
    );

    // 2. Filter by target audience ('paid' | 'free') when not targeting one specific user
    if (!record.target_user_id && (target === "paid" || target === "free")) {
      const { data: paidRows, error: paidError } = await supabase
        .from("user_access")
        .select("user_id")
        .eq("is_paid", true);

      if (paidError) throw paidError;

      const paidUserIds = new Set((paidRows ?? []).map((r) => r.user_id));

      candidateRows = candidateRows.filter((row) =>
        target === "paid"
          ? paidUserIds.has(row.user_id)
          : !paidUserIds.has(row.user_id),
      );
    }

    // Deduplicate tokens
    const uniqueTokens = Array.from(
      new Set(candidateRows.map((row) => row.token)),
    );

    if (uniqueTokens.length === 0) {
      await updateNotificationStatus(0, "no_tokens");
      return new Response(
        JSON.stringify({ ok: true, sent_count: 0, status: "no_tokens" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    // 3. Send in chunks of 100 via Expo Push API
    const chunks = chunkArray(uniqueTokens, CHUNK_SIZE);
    let sentCount = 0;
    let failedCount = 0;

    for (const chunk of chunks) {
      const messages = chunk.map((to) => ({
        to,
        sound: "default",
        title: record!.title.trim(),
        body: record!.body.trim(),
        channelId: "default",
        data: { notificationId: record!.id },
      }));

      const expoRes = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messages),
      });

      if (!expoRes.ok) {
        failedCount += chunk.length;
        console.error(
          "Expo push batch failed:",
          expoRes.status,
          await expoRes.text(),
        );
        continue;
      }

      const expoJson = await expoRes.json();
      const tickets: Array<{ status?: string; message?: string }> =
        Array.isArray(expoJson?.data) ? expoJson.data : [];

      for (const ticket of tickets) {
        if (ticket.status === "ok") {
          sentCount += 1;
        } else {
          failedCount += 1;
          console.error("Expo push ticket error:", ticket);
        }
      }
    }

    let finalStatus: "sent" | "partial" | "failed" = "sent";
    if (sentCount === 0) {
      finalStatus = "failed";
    } else if (failedCount > 0) {
      finalStatus = "partial";
    }

    await updateNotificationStatus(sentCount, finalStatus);

    return new Response(
      JSON.stringify({
        ok: true,
        target: record.target_user_id ? `user:${record.target_user_id}` : target,
        total_tokens: uniqueTokens.length,
        sent_count: sentCount,
        failed_count: failedCount,
        status: finalStatus,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("send-notification error:", err);
    await updateNotificationStatus(0, "failed");
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Unknown error",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
});
