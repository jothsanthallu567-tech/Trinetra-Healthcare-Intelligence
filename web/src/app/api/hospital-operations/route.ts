import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile, rename } from "fs/promises";
import path from "path";
import { createClient } from "@/lib/supabase/server";

type WaitUpdate = {
  id: string;
  hospitalId: string;
  department: string;
  tokensWaiting: number;
  waitingMinutes: number;
  currentToken: string;
  updatedAt: string;
};

type CapacityUpdate = {
  id: string;
  hospitalId: string;
  totalBeds: number;
  occupiedBeds: number;
  totalIcuBeds: number;
  occupiedIcuBeds: number;
  updatedAt: string;
};

type EquipmentReport = {
  id: string;
  hospitalId: string;
  equipment: string;
  department: string;
  description: string;
  status: "Reported" | "Resolved";
  reportedAt: string;
  resolvedAt?: string;
};

type Store = {
  waits: WaitUpdate[];
  capacity: CapacityUpdate[];
  equipment: EquipmentReport[];
};

const dataDir = path.join(process.cwd(), "data");
const dataFile = path.join(dataDir, "hospital-operations.json");

async function readStore(): Promise<Store> {
  try {
    const raw = await readFile(dataFile, "utf8");
    const parsed = JSON.parse(raw);
    return {
      waits: Array.isArray(parsed.waits) ? parsed.waits : [],
      capacity: Array.isArray(parsed.capacity) ? parsed.capacity : [],
      equipment: Array.isArray(parsed.equipment) ? parsed.equipment : [],
    };
  } catch {
    return { waits: [], capacity: [], equipment: [] };
  }
}

async function saveStore(store: Store) {
  await mkdir(dataDir, { recursive: true });
  const temp = dataFile + ".tmp";
  await writeFile(temp, JSON.stringify(store, null, 2), { mode: 0o600 });
  await rename(temp, dataFile);
}

function latestBy<T extends { updatedAt?: string; reportedAt?: string }>(
  records: T[]
) {
  return [...records].sort((a, b) =>
    String(b.updatedAt || b.reportedAt).localeCompare(
      String(a.updatedAt || a.reportedAt)
    )
  );
}

// Public read-only snapshot for patients viewing a hospital profile.
export async function GET(request: NextRequest) {
  const hospitalId = request.nextUrl.searchParams.get("hospitalId")?.trim();

  if (!hospitalId || hospitalId.length > 200) {
    return NextResponse.json(
      { error: "A valid hospital reference is required." },
      { status: 400 }
    );
  }

  const store = await readStore();

  const waits = latestBy(
    store.waits.filter((item) => item.hospitalId === hospitalId)
  );

  const capacity = latestBy(
    store.capacity.filter((item) => item.hospitalId === hospitalId)
  );

  const equipment = store.equipment
    .filter((item) => item.hospitalId === hospitalId)
    .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));

  return NextResponse.json(
    {
      waits,
      capacity: capacity[0] || null,
      equipment,
      retrievedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

// Updates require an authenticated, approved professional account.
// The hospital reference is taken only from the server-verified profile.
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in with your TRINETRA account." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, approval_status, hospital_id")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Your TRINETRA profile could not be verified." },
        { status: 403 }
      );
    }

    if (
      profile.approval_status !== "approved" ||
      !["doctor", "nurse", "hospital_management"].includes(profile.role)
    ) {
      return NextResponse.json(
        { error: "Your account is not approved for hospital operations." },
        { status: 403 }
      );
    }

    const hospitalId = String(profile.hospital_id || "").trim();

    if (!hospitalId) {
      return NextResponse.json(
        { error: "Your account has not yet been assigned to a hospital. Contact TRINETRA Admin." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const action = String(body.action || "");
    const store = await readStore();
    const now = new Date().toISOString();

    if (action === "wait") {
      const department = String(body.department || "").trim();
      const tokensWaiting = Number(body.tokensWaiting);
      const waitingMinutes = Number(body.waitingMinutes);
      const currentToken = String(body.currentToken || "").trim();

      if (
        !department ||
        department.length > 100 ||
        !Number.isInteger(tokensWaiting) ||
        tokensWaiting < 0 ||
        tokensWaiting > 100000 ||
        !Number.isInteger(waitingMinutes) ||
        waitingMinutes < 0 ||
        waitingMinutes > 10080
      ) {
        return NextResponse.json(
          { error: "Enter valid department, token count and waiting time." },
          { status: 400 }
        );
      }

      const item = {
        id: randomUUID(),
        hospitalId,
        department,
        tokensWaiting,
        waitingMinutes,
        currentToken: currentToken.slice(0, 40),
        updatedAt: now,
      };

      store.waits.push(item);
      await saveStore(store);

      return NextResponse.json({
        success: true,
        message: "Waiting-time information updated for your assigned hospital.",
        item,
      });
    }

    if (action === "capacity") {
      const totalBeds = Number(body.totalBeds);
      const occupiedBeds = Number(body.occupiedBeds);
      const totalIcuBeds = Number(body.totalIcuBeds);
      const occupiedIcuBeds = Number(body.occupiedIcuBeds);
      const values = [totalBeds, occupiedBeds, totalIcuBeds, occupiedIcuBeds];

      if (
        values.some((n) => !Number.isInteger(n) || n < 0 || n > 100000) ||
        occupiedBeds > totalBeds ||
        occupiedIcuBeds > totalIcuBeds
      ) {
        return NextResponse.json(
          { error: "Check bed totals and occupied-bed counts." },
          { status: 400 }
        );
      }

      const item = {
        id: randomUUID(),
        hospitalId,
        totalBeds,
        occupiedBeds,
        totalIcuBeds,
        occupiedIcuBeds,
        updatedAt: now,
      };

      store.capacity.push(item);
      await saveStore(store);

      return NextResponse.json({
        success: true,
        message: "Bed occupancy updated for your assigned hospital.",
        item,
      });
    }

    if (action === "equipment") {
      const equipment = String(body.equipment || "").trim();
      const department = String(body.department || "").trim();
      const description = String(body.description || "").trim();

      if (
        !equipment ||
        equipment.length > 120 ||
        !department ||
        department.length > 100 ||
        !description ||
        description.length > 1000
      ) {
        return NextResponse.json(
          { error: "Enter equipment, department and issue details." },
          { status: 400 }
        );
      }

      const item = {
        id: randomUUID(),
        hospitalId,
        equipment,
        department,
        description,
        status: "Reported" as const,
        reportedAt: now,
      };

      store.equipment.push(item);
      await saveStore(store);

      return NextResponse.json({
        success: true,
        message: "Equipment issue reported for your assigned hospital.",
        item,
      });
    }

    if (action === "resolve-equipment") {
      const reportId = String(body.reportId || "");
      const item = store.equipment.find(
        (entry) => entry.id === reportId && entry.hospitalId === hospitalId
      );

      if (!item) {
        return NextResponse.json(
          { error: "Equipment report not found for your hospital." },
          { status: 404 }
        );
      }

      item.status = "Resolved";
      item.resolvedAt = now;
      await saveStore(store);

      return NextResponse.json({
        success: true,
        message: "Equipment issue marked as resolved.",
      });
    }

    return NextResponse.json(
      { error: "Unknown update type." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Hospital operations update failed:", error);
    return NextResponse.json(
      { error: "Unable to save the hospital update." },
      { status: 500 }
    );
  }
}
