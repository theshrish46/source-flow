// src/app/api/machine/state.ts
import { MachineState } from "./types";

declare global {
    // eslint-disable-next-line no-var
    var globalMachineState: MachineState | undefined;
}

if (!globalThis.globalMachineState) {
    globalThis.globalMachineState = {
        currentUser: null,
        isAuthorized: false,
        tankMode: "idle",
        volumeLiters: 105,
        maxCapacity: 210,
    };
}

export const machineState = globalThis.globalMachineState;