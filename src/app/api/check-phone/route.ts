
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const { phone } = await request.json();

    if (
      typeof phone !== "string" ||
      !/^\+[1-9]\d{7,14}$/.test(phone)
    ) {
      return NextResponse.json(
        { message: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Missing server-side Supabase environment variables.");

      return NextResponse.json(
        { message: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Temporary development lookup.
    // Supabase paginates its user list, so check each page.
    const perPage = 1000;
    let page = 1;
    let exists = false;

    while (true) {
      const { data, error } =
        await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage,
        });

      if (error) {
        console.error("Phone lookup failed:", error.message);

        return NextResponse.json(
          { message: "Could not check this phone number." },
          { status: 500 }
        );
      }

      exists = data.users.some(
        (user) => user.phone === phone
      );

      if (exists || data.users.length < perPage) {
        break;
      }

      page++;
    }

    return NextResponse.json({ exists });
  } catch (error) {
    console.error("Phone check error:", error);

    return NextResponse.json(
      { message: "Something went wrong." },
      { status: 500 }
    );
  }
}
