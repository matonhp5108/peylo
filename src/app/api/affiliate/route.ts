import { NextResponse } from "next/server";

const disabledResponse = {
  error: "The Peylo ambassador program is currently disabled.",
};

export async function GET() {
  return NextResponse.json(disabledResponse, { status: 404 });
}

export async function POST() {
  return NextResponse.json(disabledResponse, { status: 404 });
}
