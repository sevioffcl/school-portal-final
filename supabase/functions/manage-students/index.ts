import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? request.headers.get("apikey") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: request.headers.get("Authorization") ?? "" } },
  });

  const { data: userData } = await caller.auth.getUser();

  if (!userData.user) {
    return reply({ error: "You are not signed in." }, 401);
  }

  const admin = createClient(url, serviceKey);

  const { data: me } = await admin.from("profiles").select("role").eq("id", userData.user.id).single();

  if (!me || me.role !== "teacher") {
    return reply({ error: "Only teachers can manage student accounts." }, 403);
  }

  const body = await request.json();

  if (body.action === "reset") {
    const userId = String(body.user_id ?? "");
    const password = String(body.password ?? "");

    if (!userId || password.length < 8) {
      return reply({ error: "A user and a password of at least 8 characters are required." }, 400);
    }

    const { data: target } = await admin.from("profiles").select("role").eq("id", userId).single();

    if (!target || target.role !== "student") {
      return reply({ error: "Passwords can only be reset for student accounts." }, 403);
    }

    const { error } = await admin.auth.admin.updateUserById(userId, { password });

    if (error) {
      return reply({ error: error.message }, 400);
    }

    return reply({ ok: true });
  }

  const students = body.students;

  if (!Array.isArray(students) || students.length === 0 || students.length > 100) {
    return reply({ error: "Send between 1 and 100 students at a time." }, 400);
  }

  const results = [];

  for (const student of students) {
    const email = String(student.email ?? "").trim().toLowerCase();
    const fullName = String(student.full_name ?? "").trim();
    const studentId = String(student.student_id ?? "").trim();
    const section = String(student.section ?? "").trim();
    const password = String(student.password ?? "");

    if (!email || !fullName || !studentId || password.length < 8) {
      results.push({ email, ok: false, error: "Name, student ID, email and password are required." });
      continue;
    }

    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (error || !created.user) {
      results.push({ email, ok: false, error: error?.message ?? "Could not create the account." });
      continue;
    }

    const { error: profileError } = await admin.from("profiles").insert({
      id: created.user.id,
      full_name: fullName,
      role: "student",
      section,
      student_id: studentId,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      results.push({
        email,
        ok: false,
        error: profileError.code === "23505" ? "That student ID is already registered." : profileError.message,
      });
      continue;
    }

    results.push({ email, ok: true });
  }

  return reply({ results });
});
