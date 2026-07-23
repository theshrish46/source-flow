// src/app/api/machine/types.ts

export type TankMode = "idle" | "filling" | "dispensing";

export interface UserSession {
  id: string;
  name: string;
  role: string;
}

export interface MachineState {
  currentUser: UserSession | null;
  isAuthorized: boolean;
  tankMode: TankMode;
  volumeLiters: number;
  maxCapacity: number;
}