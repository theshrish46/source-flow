import { NextRequest, NextResponse } from "next/server";
import { machineState } from "../state";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { command } = body as { command: "start_filling" | "start_dispensing" | "stop" };

        if (!machineState.isAuthorized) {
            return NextResponse.json({ error: "Operation rejected: Access denied. Tap RFID card." }, { status: 401 });
        }

        switch (command) {
            case "start_filling":
                machineState.tankMode = "filling";
                break;
            case "start_dispensing":
                machineState.tankMode = "dispensing";
                break;
            case "stop":
                machineState.tankMode = "idle";
                break;
            default:
                return NextResponse.json({ error: "Unknown machine command" }, { status: 400 });
        }

        return NextResponse.json({ message: `Machine mode updated to ${machineState.tankMode}`, state: machineState });
    } catch (error) {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}