import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, rename, mkdir } from "fs/promises";
import path from "path";
import { requireTrinetraAdmin } from "@/lib/trinetra-admin";

type Appointment = {
  requestId: string;
  hospitalId: string;
  patientName: string;
  mobile: string;
  department: string;
  preferredDate: string;
  preferredTime: string;
  notes?: string;
  status: string;
  createdAt: string;
};

const filePath = path.join(
  process.cwd(),
  "data",
  "appointment-requests.jsonl"
);

const allowedStatuses = [
  "Pending hospital confirmation",
  "Approved",
  "Rejected",
  "Completed",
];

async function readAppointments(): Promise<Appointment[]> {
  try {
    const content = await readFile(filePath, "utf8");

    return content
      .split("\n")
      .filter(Boolean)
      .map(line => JSON.parse(line) as Appointment);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

export async function GET() {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  try {
    const appointments = await readAppointments();

    appointments.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    return NextResponse.json({ appointments });
  } catch {
    return NextResponse.json(
      { error: "Unable to load appointment requests." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireTrinetraAdmin();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const requestId = String(body.requestId || "");
    const status = String(body.status || "");

    if (!requestId || !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid appointment update." },
        { status: 400 }
      );
    }

    const appointments = await readAppointments();
    const index = appointments.findIndex(
      appointment => appointment.requestId === requestId
    );

    if (index === -1) {
      return NextResponse.json(
        { error: "Appointment request not found." },
        { status: 404 }
      );
    }

    appointments[index] = {
      ...appointments[index],
      status,
    };

    await mkdir(path.dirname(filePath), { recursive: true });

    const temporaryPath = `${filePath}.${Date.now()}.tmp`;
    const content = appointments
      .map(appointment => JSON.stringify(appointment))
      .join("\n");

    await writeFile(
      temporaryPath,
      content ? `${content}\n` : "",
      "utf8"
    );

    await rename(temporaryPath, filePath);

    return NextResponse.json({
      success: true,
      appointment: appointments[index],
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to update appointment status." },
      { status: 500 }
    );
  }
}
