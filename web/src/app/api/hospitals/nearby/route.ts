import { connection, NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const apiKey = process.env.LOCATIONIQ_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "LocationIQ API key is not configured." },
        { status: 500 }
      );
    }

    const params = request.nextUrl.searchParams;
    const lat = Number(params.get("lat"));
    const lng = Number(params.get("lng"));

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return NextResponse.json(
        { error: "Valid latitude and longitude are required." },
        { status: 400 }
      );
    }

    const requestedRadius = Number(params.get("radius") || 5000);

    const radius = Number.isFinite(requestedRadius)
      ? Math.min(10000, Math.max(500, requestedRadius))
      : 5000;

    const apiUrl = new URL(
      "https://us1.locationiq.com/v1/nearby"
    );

    apiUrl.searchParams.set("key", apiKey);
    apiUrl.searchParams.set("lat", String(lat));
    apiUrl.searchParams.set("lon", String(lng));
    apiUrl.searchParams.set("tag", "hospital");
    apiUrl.searchParams.set("radius", String(radius));
    apiUrl.searchParams.set("limit", "50");
    apiUrl.searchParams.set("dedupe", "1");
    apiUrl.searchParams.set("format", "json");

    const response = await fetch(apiUrl.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) {
      const details = await response.text();

      console.error(
        "LocationIQ Nearby API error:",
        response.status,
        details.slice(0, 500)
      );

      return NextResponse.json(
        {
          error: "LocationIQ hospital search failed.",
          upstreamStatus: response.status,
        },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { error: "Unexpected response from LocationIQ." },
        { status: 502 }
      );
    }

    const results = data.map(
      (place: Record<string, unknown>) => {
        const placeLat = Number(place.lat);
        const placeLng = Number(place.lon);

        let distance = Number(place.distance);

        if (
          !Number.isFinite(distance) &&
          Number.isFinite(placeLat) &&
          Number.isFinite(placeLng)
        ) {
          const toRadians = (value: number) =>
            (value * Math.PI) / 180;

          const dLat = toRadians(placeLat - lat);
          const dLng = toRadians(placeLng - lng);

          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRadians(lat)) *
              Math.cos(toRadians(placeLat)) *
              Math.sin(dLng / 2) ** 2;

          distance =
            6371000 *
            2 *
            Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        }

        return {
          id: String(
            place.place_id ||
              `${placeLat}-${placeLng}-${place.name || "hospital"}`
          ),
          name: String(
            place.name || "Healthcare facility"
          ),
          address: String(
            place.display_name || "Address unavailable"
          ),
          distance: Number.isFinite(distance) ? distance : 0,
          eLoc: "",
          type: String(place.type || place.class || "hospital"),
          latitude: placeLat,
          longitude: placeLng,
          osmType: String(place.osm_type || ""),
          osmId: String(place.osm_id || ""),
        };
      }
    );

    return NextResponse.json({
      results,
      total: results.length,
      radius,
      provider: "LocationIQ",
    });
  } catch (error) {
    console.error("Nearby hospitals API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error && error.name === "TimeoutError"
            ? "LocationIQ request timed out. Please try again."
            : "An unexpected error occurred while searching for hospitals.",
      },
      { status: 500 }
    );
  }
}
