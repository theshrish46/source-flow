import { NextRequest, NextResponse } from "next/server";
import { machineState } from "../../machine/state";

// Hardcoded industrial access pin for testing
const MOCK_HARDWARE_PIN = "1234";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { action, password } = body as { action: "login" | "logout"; password?: string };

        if (action === "login") {
            if (machineState.isAuthorized) {
                return NextResponse.json({ error: "A session is already active" }, { status: 400 });
            }

            if (password === MOCK_HARDWARE_PIN) {
                machineState.currentUser = { id: "USR_102", name: "Shrish", role: "Operator" };
                machineState.isAuthorized = true;
                return NextResponse.json({ message: "Access Granted", state: machineState });
            }

            return NextResponse.json({ error: "Invalid Access Pin" }, { status: 401 });
        }

        if (action === "logout") {
            if (machineState.tankMode !== "idle") {
                return NextResponse.json({ error: "Cannot terminate session while transfer is active" }, { status: 400 });
            }
            machineState.currentUser = null;
            machineState.isAuthorized = false;
            return NextResponse.json({ message: "Logged out successfully", state: machineState });
        }

        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    } catch (error) {
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}