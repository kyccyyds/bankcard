import type { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { requireAuth } from "./api-auth";
import { prisma } from "./prisma";

class CancelledWrite extends Error {
  constructor(readonly response: NextResponse) {
    super("Catalog write cancelled");
  }
}

export async function catalogWrite(
  request: NextRequest,
  work: (tx: Prisma.TransactionClient) => Promise<NextResponse>,
): Promise<NextResponse> {
  try {
    return await prisma.$transaction(async tx => {
      // A queued request may have lost its session before acquiring the database.
      const denied = requireAuth(request);
      if (denied) return denied;
      const response = await work(tx);
      const expired = requireAuth(request);
      // Throwing here rolls back all changes, including multi-row reorders.
      if (expired) throw new CancelledWrite(expired);
      return response;
    });
  } catch (error) {
    if (error instanceof CancelledWrite) return error.response;
    throw error;
  }
}
