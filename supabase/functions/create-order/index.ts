import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: corsHeaders,
  });
}

type CartItem = {
  id: number;
  quantity: number;
  size?: string;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { error: "Method not allowed." },
      405
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Server configuration is missing.");
    }

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Verify customer authentication
    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse(
        { error: "Please sign in before placing your order." },
        401
      );
    }

    const token = authorization.slice(7);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return jsonResponse(
        { error: "Your session has expired. Please sign in again." },
        401
      );
    }

    // Verify account status
    const {
      data: accountData,
      error: accountError,
    } = await supabase.auth.admin.getUserById(user.id);

    if (accountError || !accountData.user) {
      return jsonResponse(
        { error: "Unable to verify your account." },
        403
      );
    }

    const bannedUntil = accountData.user.banned_until;

    if (
      bannedUntil &&
      new Date(bannedUntil).getTime() > Date.now()
    ) {
      return jsonResponse(
        { error: "Your account is currently deactivated." },
        403
      );
    }

    // Read order details
    const body = await req.json();
    const { customer, items } = body;

    if (
      !customer ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return jsonResponse(
        {
          error: "Customer details and cart items are required.",
        },
        400
      );
    }

    // Validate customer details
    const requiredFields = [
      "fullName",
      "email",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    for (const field of requiredFields) {
      if (
        typeof customer[field] !== "string" ||
        !customer[field].trim()
      ) {
        return jsonResponse(
          { error: `Please provide a valid ${field}.` },
          400
        );
      }
    }

    if (!/^[1-9][0-9]{5}$/.test(customer.pincode.trim())) {
      return jsonResponse(
        { error: "Please provide a valid 6-digit PIN code." },
        400
      );
    }

    if (!/^[0-9]{10}$/.test(customer.phone.trim())) {
      return jsonResponse(
        { error: "Please provide a valid 10-digit phone number." },
        400
      );
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        customer.email.trim()
      ) ||
      customer.fullName.length > 100 ||
      customer.address.length > 300
    ) {
      return jsonResponse(
        { error: "Please check your customer details." },
        400
      );
    }

    // Validate cart items
    const cartItems = items as CartItem[];

    if (
      cartItems.some(
        (item) =>
          !item ||
          !Number.isInteger(Number(item.id)) ||
          Number(item.id) <= 0
      )
    ) {
      return jsonResponse(
        { error: "Invalid product in cart." },
        400
      );
    }

    const productIds = [
      ...new Set(
        cartItems.map((item) => Number(item.id))
      ),
    ];

    // Retrieve actual product information from Supabase
    const {
      data: products,
      error: productsError,
    } = await supabase
      .from("products")
      .select("id, name, price, image_url, stock, sizes")
      .in("id", productIds);

    if (productsError || !products) {
      throw new Error("Could not verify products.");
    }

    if (products.length !== productIds.length) {
      return jsonResponse(
        {
          error: "One or more products are no longer available.",
        },
        400
      );
    }

    const verifiedItems = [];

    const requestedStock = new Map<number, number>();

    for (const item of cartItems) {
      const product = products.find(
        (product) =>
          Number(product.id) === Number(item.id)
      );

      const quantity = Number(item.quantity);

      const size =
        typeof item.size === "string"
          ? item.size.trim()
          : null;

      if (
        !product ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 20
      ) {
        return jsonResponse(
          { error: "Invalid product quantity." },
          400
        );
      }

      // Check combined quantity across all cart entries
      const combinedQuantity =
        (requestedStock.get(Number(product.id)) ?? 0) +
        quantity;

      requestedStock.set(
        Number(product.id),
        combinedQuantity
      );

      if (combinedQuantity > Number(product.stock)) {
        return jsonResponse(
          {
            error: `${product.name} does not have enough stock.`,
          },
          400
        );
      }

      // Validate selected size
      if (
        Array.isArray(product.sizes) &&
        product.sizes.length > 0 &&
        (!size || !product.sizes.includes(size))
      ) {
        return jsonResponse(
          {
            error: `Please select a valid size for ${product.name}.`,
          },
          400
        );
      }

      const price = Number(product.price);

      if (!Number.isFinite(price) || price < 0) {
        throw new Error("A product has an invalid price.");
      }

      verifiedItems.push({
        id: product.id,
        brand: "WOGUE",
        name: product.name,
        price,
        image: product.image_url,
        quantity,
        ...(size ? { size } : {}),
      });
    }

    // Calculate order total on the server
    const subtotal = verifiedItems.reduce(
      (sum, item) =>
        sum + item.price * item.quantity,
      0
    );

    const shipping = subtotal >= 999 ? 0 : 99;

    const total = subtotal + shipping;

    // Generate unique order number
    const orderNumber = `WOG-${crypto
      .randomUUID()
      .replace(/-/g, "")
      .slice(0, 12)
      .toUpperCase()}`;

    // Create order
    const {
      data: order,
      error: orderError,
    } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        order_number: orderNumber,

        customer_name: customer.fullName.trim(),
        email: customer.email.trim(),
        phone: customer.phone.trim(),

        address: customer.address.trim(),
        city: customer.city.trim(),
        state: customer.state.trim(),
        pincode: customer.pincode.trim(),

        payment_method: "Cash on Delivery",
        payment_status: "pending",

        items: verifiedItems,

        subtotal,
        shipping,
        total,

        status: "Order placed",
      })
      .select("order_number, total, created_at")
      .single();

    if (orderError) {
      console.error(
        "Order insert failed:",
        orderError.message
      );

      return jsonResponse(
        { error: "Could not save your order." },
        500
      );
    }

    // Successful response
    return jsonResponse(
      {
        success: true,
        order,
      },
      201
    );
  } catch (error) {
    console.error("Create order failed:", error);

    return jsonResponse(
      {
        error: "An unexpected error occurred while creating your order.",
      },
      500
    );
  }
});