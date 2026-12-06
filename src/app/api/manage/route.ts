import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "You must be logged in." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7);

    const {
      data: { user },
      error: userError,
    } = await admin.auth.getUser(accessToken);

    if (userError || !user || !user.email) {
      return NextResponse.json(
        { error: "Invalid or expired session." },
        { status: 401 }
      );
    }

    const { action, password, confirmation } = await request.json();

    if (action !== "deactivate" && action !== "delete") {
      return NextResponse.json(
        { error: "Invalid account action." },
        { status: 400 }
      );
    }

    if (typeof password !== "string" || !password.trim()) {
      return NextResponse.json(
        { error: "Enter your current password." },
        { status: 400 }
      );
    }

    if (
      (action === "delete" && confirmation !== "DELETE") ||
      (action === "deactivate" && confirmation !== "DEACTIVATE")
    ) {
      return NextResponse.json(
        { error: "Account action confirmation is required." },
        { status: 400 }
      );
    }

    // Separate client for password verification
    const verifier = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: verified, error: passwordError } =
      await verifier.auth.signInWithPassword({
        email: user.email,
        password,
      });

    if (
      passwordError ||
      verified.user?.id !== user.id ||
      !verified.session
    ) {
      return NextResponse.json(
        { error: "Your password is incorrect or verification failed." },
        { status: 403 }
      );
    }

    // Revoke refresh tokens across existing sessions.
    const { error: signOutError } = await admin.auth.admin.signOut(
      verified.session.access_token,
      "global"
    );

    if (signOutError) {
      return NextResponse.json(
        { error: "Unable to invalidate account sessions." },
        { status: 500 }
      );
    }

    // Temporary account deactivation
    if (action === "deactivate") {
      const { error } = await admin.auth.admin.updateUserById(
        user.id,
        {
          ban_duration: "720h",
        }
      );

      if (error) {
        console.error("Account deactivation failed:", error.message);

        return NextResponse.json(
          { error: "Unable to deactivate your account." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Your account has been deactivated for 30 days.",
      });
    }

    // Permanent account deletion
    const { error } = await admin.auth.admin.deleteUser(
      user.id,
      false
    );

    if (error) {
      console.error("Account deletion failed:", error.message);

      return NextResponse.json(
        { error: "Unable to delete your account." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your account has been permanently deleted.",
    });
  } catch (error) {
    console.error("Account management error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}