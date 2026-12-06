import { NextRequest, NextResponse } from "next/server";

type AddressComponent = {
  long_name: string;
  short_name: string;
  types: string[];
};

export async function POST(request: NextRequest) {
  try {
    const { latitude, longitude } = await request.json();

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      return NextResponse.json(
        { error: "Invalid coordinates." },
        { status: 400 }
      );
    }

    const key = process.env.GOOGLE_MAPS_API_KEY;

    if (!key) {
      return NextResponse.json(
        { error: "Location service is not configured." },
        { status: 503 }
      );
    }

    const params = new URLSearchParams({
      latlng: `${latitude},${longitude}`,
      key,
    });

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?${params}`,
      { cache: "no-store" }
    );

    const data = await response.json();

    if (!response.ok || data.status !== "OK") {
      return NextResponse.json(
        { error: "Location could not be detected." },
        { status: 422 }
      );
    }

    for (const result of data.results ?? []) {
      const components: AddressComponent[] =
        result.address_components ?? [];

      const country = components.find((c) =>
        c.types.includes("country")
      )?.short_name;

      const pincode = components.find((c) =>
        c.types.includes("postal_code")
      )?.long_name;

      if (country === "IN" && pincode && /^[1-9]\d{5}$/.test(pincode)) {
        return NextResponse.json({ pincode });
      }
    }

    return NextResponse.json(
      { error: "Indian PIN code not found." },
      { status: 422 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to detect location." },
      { status: 500 }
    );
  }
}