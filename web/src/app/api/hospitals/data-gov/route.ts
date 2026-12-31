import { NextResponse } from "next/server";


export async function GET() {
  try {
    const apiKey = process.env.DATA_GOV_API_KEY;
    const resourceId = process.env.DATA_GOV_RESOURCE_ID;

    if (!apiKey || !resourceId) {
      return NextResponse.json(
        {
          error: "Government API configuration is missing.",
          required: [
            "DATA_GOV_API_KEY",
            "DATA_GOV_RESOURCE_ID",
          ],
        },
        { status: 500 }
      );
    }

    const apiUrl = new URL(
      `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}`
    );

    apiUrl.searchParams.set("api-key", apiKey);
    apiUrl.searchParams.set("format", "json");
    apiUrl.searchParams.set("offset", "0");
    apiUrl.searchParams.set("limit", "10");

    const response = await fetch(apiUrl.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      console.error(
        "[TRINETRA Data.gov.in] API status:",
        response.status
      );

      return NextResponse.json(
        {
          error: "Unable to retrieve government hospital data.",
          upstreamStatus: response.status,
        },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (!Array.isArray(data.records)) {
      return NextResponse.json(
        {
          error: "Unexpected government API response.",
          responseKeys: Object.keys(data),
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      provider: "data.gov.in",
      dataset: "National Hospital Directory",
      total: data.total ?? null,
      count: data.count ?? data.records.length,
      fields: data.fields ?? [],
      records: data.records,
      notice:
        "Government dataset records. Individual facility information may require verification.",
    });

  } catch (error) {
    console.error(
      "[TRINETRA Data.gov.in] Error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        error: "Government hospital data service is unavailable.",
      },
      { status: 500 }
    );
  }
}
