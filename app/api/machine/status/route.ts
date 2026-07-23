import { NextResponse } from "next/server";
import { machineState } from "../state";

export async function GET() {
    // Hardware simulation logic loop
    if (machineState.tankMode === "filling" && machineState.volumeLiters < 210.0) {
        machineState.volumeLiters = Math.min(machineState.maxCapacity, machineState.volumeLiters + 1);
    } else if (machineState.tankMode === "dispensing") {
        machineState.volumeLiters = Math.max(0, machineState.volumeLiters - 1);
    }

    // Safety trigger limits
    if (machineState.volumeLiters >= machineState.maxCapacity || machineState.volumeLiters <= 0) {
        machineState.tankMode = "idle";
    }

    return NextResponse.json(machineState);
}