import { createServerFn } from "@tanstack/react-start";

const ADMIN_PHONE = "01049960198";

function normalizePhone(p: string) {
  return (p || "").replace(/[^0-9]/g, "");
}

function randomCode(len = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

export const verifyActivationCode = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; deviceId: string }) => d)
  .handler(async ({ data }) => {
    const code = (data.code || "").trim().toUpperCase();
    if (!code) return { ok: false as const, reason: "empty" };
    if (!data.deviceId) return { ok: false as const, reason: "no_device_id" };
    
    try {
      const { getSupabaseAdmin } = await import("@/integrations/supabase/client.server");
      const supabaseAdmin = await getSupabaseAdmin();
      
      const { data: row, error } = await supabaseAdmin
        .from("activation_codes")
        .select("id, code, active, used_by_device_id")
        .eq("code", code)
        .maybeSingle();
      
      if (error || !row) {
        console.error("[verifyActivationCode] Code not found:", error);
        return { ok: false as const, reason: "not_found" };
      }
      
      if (!row.active) {
        console.warn("[verifyActivationCode] Code inactive:", code);
        return { ok: false as const, reason: "inactive" };
      }
      
      if (row.used_by_device_id && row.used_by_device_id !== data.deviceId) {
        console.warn("[verifyActivationCode] Code already used by another device:", code);
        return { ok: false as const, reason: "already_used" };
      }
      
      if (row.used_by_device_id === data.deviceId) {
        console.log("[verifyActivationCode] Code already used by this device:", code);
        return { ok: true as const };
      }
      
      await supabaseAdmin
        .from("activation_codes")
        .update({ used_by_device_id: data.deviceId })
        .eq("id", row.id);
      
      console.log("[verifyActivationCode] Code verified and assigned to device:", code, data.deviceId);
      return { ok: true as const };
    } catch (err) {
      console.error("[verifyActivationCode] Error:", err);
      return { ok: false as const, reason: "error" };
    }
  });

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string }) => d)
  .handler(async ({ data }) => {
    try {
      const normalized = normalizePhone(data.phone);
      console.log("[adminLogin] Attempting login with:", normalized);
      console.log("[adminLogin] Expected admin phone:", ADMIN_PHONE);
      const isAdmin = normalized === ADMIN_PHONE;
      console.log("[adminLogin] Admin check result:", isAdmin);
      return { ok: isAdmin };
    } catch (err) {
      console.error("[adminLogin] Error:", err);
      throw err;
    }
  });

async function requireAdmin(phone: string) {
  const normalized = normalizePhone(phone);
  if (normalized !== ADMIN_PHONE) {
    console.error("[requireAdmin] Unauthorized access attempt with phone:", normalized);
    throw new Error("Forbidden");
  }
}

export const adminListCodes = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string }) => d)
  .handler(async ({ data }) => {
    try {
      await requireAdmin(data.phone);
      console.log("[adminListCodes] Listing codes for admin");
      const { getSupabaseAdmin } = await import("@/integrations/supabase/client.server");
      const supabaseAdmin = await getSupabaseAdmin();
      
      const { data: rows, error } = await supabaseAdmin
        .from("activation_codes")
        .select("id, code, active, used_by_device_id, created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) {
        console.error("[adminListCodes] Supabase error:", error);
        throw error;
      }
      console.log("[adminListCodes] Retrieved", rows?.length || 0, "codes");
      return rows || [];
    } catch (err) {
      console.error("[adminListCodes] Error:", err);
      throw err;
    }
  });

export const adminCreateCode = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string }) => d)
  .handler(async ({ data }) => {
    try {
      await requireAdmin(data.phone);
      const { getSupabaseAdmin } = await import("@/integrations/supabase/client.server");
      const supabaseAdmin = await getSupabaseAdmin();
      
      const code = randomCode(8);
      console.log("[adminCreateCode] Creating random code:", code);
      const { data: row, error } = await supabaseAdmin
        .from("activation_codes")
        .insert({
          code,
          used_by_device_id: null,
          active: true,
          created_at: new Date().toISOString(),
        })
        .select("*")
        .single();
      if (error) {
        console.error("[adminCreateCode] Supabase error:", error);
        throw error;
      }
      console.log("[adminCreateCode] Code created successfully:", code);
      return row;
    } catch (err) {
      console.error("[adminCreateCode] Error:", err);
      throw err;
    }
  });

export const adminToggleCode = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string; id: string; active: boolean }) => d)
  .handler(async ({ data }) => {
    try {
      await requireAdmin(data.phone);
      const { getSupabaseAdmin } = await import("@/integrations/supabase/client.server");
      const supabaseAdmin = await getSupabaseAdmin();
      
      console.log("[adminToggleCode] Toggling code id:", data.id, "to active:", data.active);
      const { error } = await supabaseAdmin
        .from("activation_codes")
        .update({ active: data.active })
        .eq("id", data.id);
      if (error) {
        console.error("[adminToggleCode] Supabase error:", error);
        throw error;
      }
      console.log("[adminToggleCode] Code toggled successfully");
      return { ok: true };
    } catch (err) {
      console.error("[adminToggleCode] Error:", err);
      throw err;
    }
  });

export const adminDeleteCode = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string; id: string }) => d)
  .handler(async ({ data }) => {
    try {
      await requireAdmin(data.phone);
      const { getSupabaseAdmin } = await import("@/integrations/supabase/client.server");
      const supabaseAdmin = await getSupabaseAdmin();
      
      console.log("[adminDeleteCode] Deleting code id:", data.id);
      const { error } = await supabaseAdmin
        .from("activation_codes")
        .delete()
        .eq("id", data.id);
      if (error) {
        console.error("[adminDeleteCode] Supabase error:", error);
        throw error;
      }
      console.log("[adminDeleteCode] Code deleted successfully");
      return { ok: true };
    } catch (err) {
      console.error("[adminDeleteCode] Error:", err);
      throw err;
    }
  });

export const adminGetCodeStats = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string }) => d)
  .handler(async ({ data }) => {
    try {
      await requireAdmin(data.phone);
      const { getSupabaseAdmin } = await import("@/integrations/supabase/client.server");
      const supabaseAdmin = await getSupabaseAdmin();
      
      const { data: rows, error } = await supabaseAdmin
        .from("activation_codes")
        .select("id, code, active, used_by_device_id, created_at");
      
      if (error) {
        console.error("[adminGetCodeStats] Error:", error);
        throw error;
      }

      const stats = {
        total: rows?.length || 0,
        active: rows?.filter(r => r.active).length || 0,
        inactive: rows?.filter(r => !r.active).length || 0,
        used: rows?.filter(r => r.used_by_device_id).length || 0,
        codes: rows || []
      };

      console.log("[adminGetCodeStats] Stats retrieved:", stats);
      return stats;
    } catch (err) {
      console.error("[adminGetCodeStats] Error:", err);
      throw err;
    }
  });

// 약 300개의 랜덤 코드 생성 함수 (관리자만)
export const adminGenerateBulkCodes = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string; count?: number }) => d)
  .handler(async ({ data }) => {
    try {
      await requireAdmin(data.phone);
      const { getSupabaseAdmin } = await import("@/integrations/supabase/client.server");
      const supabaseAdmin = await getSupabaseAdmin();
      
      const count = data.count || 300;
      console.log("[adminGenerateBulkCodes] Starting bulk code generation:", count);
      
      // 이미 존재하는 코드 확인
      const { data: existingCodes, error: fetchError } = await supabaseAdmin
        .from("activation_codes")
        .select("code");
      
      if (fetchError) {
        console.error("[adminGenerateBulkCodes] Error fetching existing codes:", fetchError);
        throw fetchError;
      }
      
      const existingCodeSet = new Set((existingCodes || []).map(r => r.code));
      console.log("[adminGenerateBulkCodes] Found", existingCodeSet.size, "existing codes");
      
      // 중복 없는 새 코드 생성
      const newCodes: string[] = [];
      let attempts = 0;
      const maxAttempts = count * 10; // 최대 시도 횟수
      
      while (newCodes.length < count && attempts < maxAttempts) {
        const code = randomCode(8);
        if (!existingCodeSet.has(code)) {
          newCodes.push(code);
          existingCodeSet.add(code);
        }
        attempts++;
      }
      
      console.log("[adminGenerateBulkCodes] Generated", newCodes.length, 'unique new codes in', attempts, 'attempts');
      
      // 배치 삽입
      const batchSize = 100;
      const createdAt = new Date().toISOString();
      let totalInserted = 0;
      
      for (let i = 0; i < newCodes.length; i += batchSize) {
        const batch = newCodes.slice(i, i + batchSize);
        const insertData = batch.map(code => ({
          code,
          used_by_device_id: null,
          active: true,
          created_at: createdAt,
        }));
        
        const { data: inserted, error: insertError } = await supabaseAdmin
          .from("activation_codes")
          .insert(insertData)
          .select("*");
        
        if (insertError) {
          console.error("[adminGenerateBulkCodes] Insert error at batch", i / batchSize, ":", insertError);
          throw insertError;
        }
        
        totalInserted += inserted?.length || 0;
        console.log("[adminGenerateBulkCodes] Inserted batch", Math.floor(i / batchSize) + 1, "of", Math.ceil(newCodes.length / batchSize));
      }
      
      console.log("[adminGenerateBulkCodes] Successfully created", totalInserted, 'codes');
      return {
        ok: true,
        created: totalInserted,
        message: `성공적으로 ${totalInserted}개의 코드를 생성했습니다.`
      };
    } catch (err) {
      console.error("[adminGenerateBulkCodes] Error:", err);
      throw err;
    }
  });
