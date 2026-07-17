import { NextResponse } from "next/server";

const disabledResponse = {
  error: "The Peylo ambassador program is currently disabled.",
};

export async function GET(request: Request) {
  return NextResponse.redirect(new URL("/", request.url));
}

export async function POST() {
  return NextResponse.json(disabledResponse, { status: 404 });
}
