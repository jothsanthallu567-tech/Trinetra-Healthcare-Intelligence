import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { appendFile, mkdir } from "fs/promises";
import path from "path";


const departments = [
  "General Medicine", "Cardiology", "Neurology", "Orthopaedics",
  "Paediatrics", "Dermatology", "Ophthalmology", "ENT",
  "Obstetrics and Gynaecology", "General Surgery", "Urology",
  "Nephrology", "Oncology", "Pulmonology", "Gastroenterology",
  "Psychiatry", "Dentistry", "Physiotherapy",
];

const times = ["Morning", "Afternoon", "Evening"];

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const hospitalId = String(body.hospitalId || "").trim();
    const patientName = String(body.patientName || "").trim();
    const mobile = String(body.mobile || "").trim();
    const department = String(body.department || "").trim();
    const preferredDate = String(body.preferredDate || "").trim();
    const preferredTime = String(body.preferredTime || "").trim();
    const notes = String(body.notes || "").trim();

    if (!hospitalId || hospitalId.length > 200) {
      return NextResponse.json({ error: "Invalid hospital reference." }, { status: 400 });
    }

    if (patientName.length < 2 || patientName.length > 100) {
      return NextResponse.json({ error: "Enter a valid patient name." }, { status: 400 });
    }

    if (!/^[0-9+() -]{8,16}$/.test(mobile)) {
      return NextResponse.json({ error: "Enter a valid mobile number." }, { status: 400 });
    }

    if (!departments.includes(department)) {
      return NextResponse.json({ error: "Select a valid department." }, { status: 400 });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      return NextResponse.json({ error: "Select a valid appointment date." }, { status: 400 });
    }

    const date = new Date(`${preferredDate}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (Number.isNaN(date.getTime()) || date < today ||
        date.toISOString().slice(0, 10) !== preferredDate) {
      return NextResponse.json({ error: "Appointment date cannot be in the past." }, { status: 400 });
    }

    if (!times.includes(preferredTime)) {
      return NextResponse.json({ error: "Select a preferred time." }, { status: 400 });
    }

    if (notes.length > 1000) {
      return NextResponse.json({ error: "Additional information is too long." }, { status: 400 });
    }

    const requestId = `TRI-${randomUUID().slice(0, 8).toUpperCase()}`;

    const appointment = {
      requestId,
      hospitalId,
      patientName,
      mobile,
      department,
      preferredDate,
      preferredTime,
      notes,
      status: "Pending hospital confirmation",
      createdAt: new Date().toISOString(),
    };

    const dataDirectory = path.join(process.cwd(), "data");
    await mkdir(dataDirectory, { recursive: true });
    await appendFile(
      path.join(dataDirectory, "appointment-requests.jsonl"),
      JSON.stringify(appointment) + "\n",
      { encoding: "utf8", mode: 0o600 }
    );

    return NextResponse.json(
      {
        success: true,
        requestId,
        status: appointment.status,
        message: "Your appointment request has been recorded.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save your request. Please try again." },
      { status: 500 }
    );
  }
}
