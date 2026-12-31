
import { connection, NextRequest, NextResponse } from "next/server";


const API_URL = "https://api.data.gov.in/resource";

type GovernmentRecord = Record<string, unknown>;

function clean(value: unknown): string {
  if (value === null || value === undefined) return "";

  const result = String(value).trim();

  if (
    !result ||
    result === "0" ||
    result.toLowerCase() === "na" ||
    result.toLowerCase() === "null"
  ) {
    return "";
  }

  return result;
}

function parseCoordinates(value: unknown) {
  const text = clean(value);
  if (!text) return {};

  const parts = text.split(",").map((part) => Number(part.trim()));

  if (
    parts.length !== 2 ||
    !Number.isFinite(parts[0]) ||
    !Number.isFinite(parts[1]) ||
    Math.abs(parts[0]) > 90 ||
    Math.abs(parts[1]) > 180
  ) {
    return {};
  }

  return {
    latitude: parts[0],
    longitude: parts[1],
  };
}

function mapHospital(record: GovernmentRecord) {
  const coordinates = parseCoordinates(
    record.location_coordinates
  );

  const name = clean(record.hospital_name);

  return {
    id: clean(record.sr_no) || name,
    name,
    city:
      clean(record.town) ||
      clean(record.subdistrict) ||
      clean(record.district),
    district: clean(record.district),
    state: clean(record.state),
    pincode: clean(record.pincode),
    address: [
      clean(record.address_original_first_line),
      clean(record.location),
      clean(record.district),
      clean(record.state),
      clean(record.pincode),
    ]
      .filter(Boolean)
      .join(", "),
    category: clean(record.hospital_category),
    type: clean(record.hospital_care_type),
    medicineSystem: clean(record.discipline_systems_of_medicine),
    phone: clean(record.telephone),
    mobile: clean(record.mobile_number),
    emergencyNumber: clean(record.emergency_num),
    ambulanceNumber: clean(record.ambulance_phone_no),
    bloodBankNumber: clean(record.bloodbank_phone_no),
    tollFree: clean(record.tollfree),
    helpline: clean(record.helpline),
    email: clean(record.hospital_primary_email_id),
    secondaryEmail: clean(record.hospital_secondary_email_id),
    website: clean(record.website),
    specialties: clean(record.specialties),
    facilities: clean(record.facilities),
    accreditation: clean(record.accreditation),
    totalBeds: clean(record.total_num_beds),
    emergencyServices: clean(record.emergency_services),
    ...coordinates,
    source: "data.gov.in",
  };
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const apiKey = process.env.DATA_GOV_API_KEY;
    const resourceId =
      process.env.DATA_GOV_HOSPITAL_RESOURCE_ID;

    if (!apiKey || !resourceId) {
      return NextResponse.json(
        {
          error:
            "Missing DATA_GOV_API_KEY or DATA_GOV_HOSPITAL_RESOURCE_ID in .env.local",
        },
        { status: 500 }
      );
    }

    const searchParams = request.nextUrl.searchParams;

    const query = clean(searchParams.get("q")).toLowerCase();
    const requestedLimit = Number(searchParams.get("limit") || 50);
    const limit = Math.min(
      Math.max(Number.isFinite(requestedLimit) ? requestedLimit : 50, 1),
      100
    );

    const offset = Math.max(
      0,
      Number(searchParams.get("offset") || 0)
    );

    const params = new URLSearchParams({
      "api-key": apiKey,
      format: "json",
      limit: String(limit),
      offset: String(offset),
    });

    // Use the API's full-text query parameter when a search term is supplied.
    if (query) {
      params.set("q", query);
    }

    const response = await fetch(
      `${API_URL}/${encodeURIComponent(resourceId)}?${params.toString()}`,
      {
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      console.error(
        "[TRINETRA data.gov.in] API status:",
        response.status,
        errorText.slice(0, 500)
      );

      return NextResponse.json(
        {
          error: "The government hospital directory could not be retrieved.",
          providerStatus: response.status,
        },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (!Array.isArray(data.records)) {
      console.error(
        "[TRINETRA data.gov.in] Unexpected response structure"
      );

      return NextResponse.json(
        { error: "Unexpected response from the government directory." },
        { status: 502 }
      );
    }

    let results = (data.records as GovernmentRecord[])
      .map(mapHospital)
      .filter((hospital) => hospital.name);

    // Local filtering provides a fallback if the upstream API
    // does not apply its full-text query parameter.
    if (query) {
      results = results.filter((hospital) => {
        const searchable = [
          hospital.name,
          hospital.city,
          hospital.district,
          hospital.state,
          hospital.pincode,
          hospital.address,
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(query);
      });
    }

    return NextResponse.json({
      results,
      total: Number(data.total ?? results.length),
      count: results.length,
      offset,
      provider: "data.gov.in",
      resourceId,
      sourceUpdated: "As reported by the dataset catalogue",
      attribution: "https://data.gov.in/",
      notice:
        "Records are sourced from the National Hospital Directory. Information may be incomplete or outdated and should be confirmed with the facility.",
    });
  } catch (error) {
    console.error("[TRINETRA directory] Error:", error);

    return NextResponse.json(
      {
        error:
          "Unable to connect to the government hospital directory.",
      },
      { status: 500 }
    );
  }
}
