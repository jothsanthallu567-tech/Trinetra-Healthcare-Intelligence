import { connection, NextRequest, NextResponse } from "next/server";

type LocationRecord = Record<string, unknown>;

function getText(value: unknown): string {
  return typeof value === "string" ? value.toLowerCase().trim() : "";
}

function classifyHealthcarePlace(place: LocationRecord): string {
  const address =
    place.address && typeof place.address === "object"
      ? (place.address as LocationRecord)
      : {};

  const tags =
    place.tags && typeof place.tags === "object"
      ? (place.tags as LocationRecord)
      : {};

  const sourceClass = getText(place.class);
  const sourceType = getText(place.type);
  const healthcare = getText(tags.healthcare || place.healthcare);
  const amenity = getText(tags.amenity || place.amenity);

  const name = getText(
    place.name ||
    address.name ||
    place.display_name
  );

  // Clear facility names take priority over generic API metadata.
  if (
    /\b(diagnostic|diagnostics|laboratory|laboratories|pathology lab|scan centre|scan center)\b/.test(name)
  ) {
    return "Diagnostic Centre";
  }

  if (
    /\b(clinic|homeopathy|dental|dentist|doctors clinic|eye clinic|skin clinic)\b/.test(name)
  ) {
    return "Clinic";
  }

  if (
    /\b(hospital|nursing home|medical institute|medical college hospital)\b/.test(name)
  ) {
    return "Hospital";
  }

  // Use structured healthcare metadata when the name is inconclusive.
  if (
    healthcare === "laboratory" ||
    healthcare === "diagnostics" ||
    ["laboratory", "diagnostics", "diagnostic_centre"].includes(sourceType)
  ) {
    return "Diagnostic Centre";
  }

  if (
    ["clinic", "doctors", "dentist"].includes(sourceType) ||
    ["clinic", "doctor", "dentist"].includes(healthcare)
  ) {
    return "Clinic";
  }

  if (
    sourceType === "hospital" ||
    healthcare === "hospital" ||
    amenity === "hospital"
  ) {
    return "Hospital";
  }

  if (
    sourceClass === "healthcare" ||
    sourceClass === "amenity" ||
    healthcare ||
    amenity
  ) {
    return "Other Healthcare Facility";
  }

  return "Other Healthcare Facility";
}

function isHealthcarePlace(place: LocationRecord): boolean {
  const sourceClass = getText(place.class);
  const sourceType = getText(place.type);

  const address =
    place.address && typeof place.address === "object"
      ? (place.address as LocationRecord)
      : {};

  const name = getText(
    place.name ||
    address.name ||
    place.display_name
  );

  const healthcareTypes = [
    "hospital",
    "clinic",
    "doctors",
    "dentist",
    "laboratory",
    "nursing_home",
    "healthcare",
    "diagnostics",
    "pharmacy",
  ];

  return (
    sourceClass === "healthcare" ||
    (sourceClass === "amenity" &&
      healthcareTypes.includes(sourceType)) ||
    healthcareTypes.includes(sourceType) ||
    /\b(hospital|clinic|diagnostic|laboratory|nursing home|health centre|health center)\b/.test(name)
  );
}

function mapPlace(place: LocationRecord, index: number) {
  const address =
    place.address && typeof place.address === "object"
      ? (place.address as LocationRecord)
      : {};

  const category = classifyHealthcarePlace(place);

  const distance = Number(place.distance);

  return {
    id: String(place.place_id || place.osm_id || index + 1),
    name: String(
      place.name ||
      address.name ||
      String(place.display_name || "").split(",")[0] ||
      "Unnamed Healthcare Facility"
    ),
    city: String(place.display_name || "Address unavailable"),
    district: String(address.county || address.city_district || ""),
    state: String(address.state || ""),
    type: category,
    category,
    sourceClass: String(place.class || ""),
    sourceType: String(place.type || ""),
    osmType: String(place.osm_type || ""),
    osmId: String(place.osm_id || ""),
    ...(Number.isFinite(Number(place.lat))
      ? { latitude: Number(place.lat) }
      : {}),
    ...(Number.isFinite(Number(place.lon))
      ? { longitude: Number(place.lon) }
      : {}),
    services: ["LocationIQ mapped healthcare facility"],
    ...(Number.isFinite(distance) && distance >= 0
      ? { distanceKm: distance / 1000 }
      : {}),
  };
}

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

    const query = (
      request.nextUrl.searchParams.get("q") || ""
    ).trim();

    if (query.length < 3 || query.length > 150) {
      return NextResponse.json(
        { error: "Enter a valid location or PIN code." },
        { status: 400 }
      );
    }

    // PIN CODE SEARCH
    if (/^\d{6}$/.test(query)) {
      const geocodeUrl = new URL(
        "https://us1.locationiq.com/v1/search"
      );

      geocodeUrl.searchParams.set("key", apiKey);
      geocodeUrl.searchParams.set("q", `${query}, India`);
      geocodeUrl.searchParams.set("format", "json");
      geocodeUrl.searchParams.set("countrycodes", "in");
      geocodeUrl.searchParams.set("addressdetails", "1");
      geocodeUrl.searchParams.set("normalizeaddress", "1");
      geocodeUrl.searchParams.set("limit", "10");

      const geocodeResponse = await fetch(geocodeUrl.toString(), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });

      if (!geocodeResponse.ok) {
        console.error(
          "LocationIQ PIN geocoding failed:",
          geocodeResponse.status,
          (await geocodeResponse.text()).slice(0, 300)
        );

        return NextResponse.json(
          { error: "Unable to locate this PIN code. Please try again." },
          { status: 502 }
        );
      }

      const geocodeData = await geocodeResponse.json();

      if (!Array.isArray(geocodeData) || geocodeData.length === 0) {
        return NextResponse.json({
          results: [],
          total: 0,
          provider: "LocationIQ",
          message: "This PIN code could not be located.",
        });
      }

      const location = geocodeData.find((place: LocationRecord) => {
        const lat = Number(place.lat);
        const lon = Number(place.lon);
        return Number.isFinite(lat) && Number.isFinite(lon);
      });

      if (!location) {
        return NextResponse.json({
          results: [],
          total: 0,
          provider: "LocationIQ",
          message: "No geographic coordinates found for this PIN code.",
        });
      }

      const nearbyUrl = new URL(
        "https://us1.locationiq.com/v1/nearby"
      );

      nearbyUrl.searchParams.set("key", apiKey);
      nearbyUrl.searchParams.set("lat", String(Number(location.lat)));
      nearbyUrl.searchParams.set("lon", String(Number(location.lon)));
      nearbyUrl.searchParams.set("tag", "hospital");
      nearbyUrl.searchParams.set("radius", "10000");
      nearbyUrl.searchParams.set("limit", "50");
      nearbyUrl.searchParams.set("dedupe", "1");
      nearbyUrl.searchParams.set("format", "json");

      const nearbyResponse = await fetch(nearbyUrl.toString(), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });

      if (!nearbyResponse.ok) {
        console.error(
          "LocationIQ PIN nearby search failed:",
          nearbyResponse.status,
          (await nearbyResponse.text()).slice(0, 300)
        );

        return NextResponse.json(
          { error: "Unable to retrieve nearby healthcare facilities. Please try again." },
          { status: 502 }
        );
      }

      const nearbyData = await nearbyResponse.json();

      if (!Array.isArray(nearbyData)) {
        return NextResponse.json(
          { error: "Unexpected response from LocationIQ Nearby API." },
          { status: 502 }
        );
      }

      const results = nearbyData
        .filter((place: LocationRecord) =>
          Boolean(
            String(place.name || "").trim() ||
            String(place.display_name || "").trim()
          )
        )
        .map((place: LocationRecord, index: number) =>
          mapPlace(place, index)
        );

      return NextResponse.json({
        results,
        total: results.length,
        provider: "LocationIQ",
        searchedPinCode: query,
        radiusKm: 10,
        attribution: "https://locationiq.com/attribution",
        notice: "Results are mapped healthcare facilities around the PIN code location, not an independently verified directory.",
      });
    }

    // CITY / HOSPITAL / CLINIC SEARCH
    // Search for facility categories separately instead of searching
    // only for the city name (which usually returns the city itself).

    const searchTerms = [
      `hospital in ${query}, India`,
      `clinic in ${query}, India`,
      `diagnostic centre in ${query}, India`,
      `diagnostic center in ${query}, India`,
    ];

    const searchResponses = await Promise.all(
      searchTerms.map(async (term) => {
        const apiUrl = new URL(
          "https://us1.locationiq.com/v1/search"
        );

        apiUrl.searchParams.set("key", apiKey);
        apiUrl.searchParams.set("q", term);
        apiUrl.searchParams.set("format", "json");
        apiUrl.searchParams.set("countrycodes", "in");
        apiUrl.searchParams.set("addressdetails", "1");
        apiUrl.searchParams.set("normalizeaddress", "1");
        apiUrl.searchParams.set("limit", "50");

        const response = await fetch(apiUrl.toString(), {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(20000),
        });

        if (!response.ok) {
          console.error(
            "LocationIQ category search failed:",
            response.status,
            term,
            (await response.text()).slice(0, 200)
          );
          return [];
        }

        const data: unknown = await response.json();

        return Array.isArray(data)
          ? (data as LocationRecord[])
          : [];
      })
    );

    const allRecords = searchResponses.flat();

    // Keep healthcare records and remove duplicates.
    const uniqueRecords = new Map<string, LocationRecord>();

    for (const place of allRecords) {
      if (!isHealthcarePlace(place)) continue;

      const osmType = String(place.osm_type || "");
      const osmId = String(place.osm_id || "");
      const placeId = String(place.place_id || "");

      const name = String(
        place.name ||
        place.display_name ||
        "Unknown facility"
      ).trim().toLowerCase();

      const latitude = String(place.lat || "");
      const longitude = String(place.lon || "");

      const uniqueKey =
        osmType && osmId
          ? `${osmType}:${osmId}`
          : placeId
            ? `place:${placeId}`
            : `${name}:${latitude}:${longitude}`;

      if (!uniqueRecords.has(uniqueKey)) {
        uniqueRecords.set(uniqueKey, place);
      }
    }

    const results = Array.from(uniqueRecords.values()).map(
      (place, index) => mapPlace(place, index)
    );

    return NextResponse.json({
      results,
      total: results.length,
      provider: "LocationIQ",
      searchedCity: query,
      attribution: "https://locationiq.com/attribution",
      notice: "Results are based on mapped LocationIQ data and are not independently verified.",
    });
  } catch (error) {
    console.error("LocationIQ healthcare search error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error && error.name === "TimeoutError"
            ? "LocationIQ search timed out. Please try again."
            : "An unexpected error occurred during healthcare search.",
      },
      { status: 500 }
    );
  }
}
